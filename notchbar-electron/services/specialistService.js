/**
 * Specialist tool integrations:
 * 1. AI Coding: scans real local Claude Code (~/.claude/projects) and Codex (~/.codex/sessions) logs
 * 2. Analytics: real Plausible and DataFast API calls using safeStorage keys
 * 3. Revenue: real Stripe and Gumroad API calls using safeStorage keys
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

function walkJsonlFiles(dir, out = [], depth = 0) {
  if (!fs.existsSync(dir) || depth > 4) return out;
  try {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walkJsonlFiles(full, out, depth + 1);
      else if (entry.name.endsWith('.jsonl')) out.push(full);
    }
  } catch {
    // Ignore unreadable subdirs
  }
  return out;
}

class SpecialistService {
  constructor(storage) {
    this.storage = storage;
  }

  getAiCodingStats() {
    const home = os.homedir();
    const claudeDir = path.join(home, '.claude', 'projects');
    const codexDir = path.join(home, '.codex', 'sessions');
    const files = [...walkJsonlFiles(claudeDir), ...walkJsonlFiles(codexDir)];

    let inputTokens = 0;
    let outputTokens = 0;
    let messages = 0;
    const activeDays = new Set();

    for (const file of files.slice(-120)) {
      try {
        const lines = fs.readFileSync(file, 'utf8').split('\n');
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const row = JSON.parse(line);
            const ts = row.timestamp || row.createdAt;
            if (ts) activeDays.add(String(ts).slice(0, 10));
            const usage = row.message?.usage || row.usage;
            if (usage) {
              inputTokens += Number(usage.input_tokens || 0);
              outputTokens += Number(usage.output_tokens || 0);
              messages += 1;
            }
          } catch {
            // Skip malformed JSONL line
          }
        }
      } catch {
        // Skip unreadable log
      }
    }

    const estCostUsd = Number(
      ((inputTokens / 1_000_000) * 3 + (outputTokens / 1_000_000) * 15).toFixed(2)
    );

    return {
      foundLogs: files.length > 0,
      filesScanned: files.length,
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      messages,
      streakDays: activeDays.size,
      estCostUsd,
      claudeDir,
      codexDir,
    };
  }

  async getAnalytics(siteOverride) {
    const site = (siteOverride ?? this.storage.store.get('analyticsSite') ?? '').trim();
    if (siteOverride !== undefined) this.storage.store.set('analyticsSite', site);

    const plausibleKey = this.storage.getSecret('plausible');
    const datafastKey = this.storage.getSecret('datafast');

    if (!plausibleKey && !datafastKey) {
      return {
        configured: false,
        provider: 'None',
        site,
        message: 'Add a Plausible or DataFast API key in Settings to view live site visitors.',
      };
    }

    if (plausibleKey && site) {
      const base = `https://plausible.io/api/v1/stats`;
      const headers = { Authorization: `Bearer ${plausibleKey}` };
      const [aggRes, rtRes] = await Promise.all([
        fetch(`${base}/aggregate?site_id=${encodeURIComponent(site)}&period=day&metrics=visitors,pageviews`, { headers }),
        fetch(`${base}/realtime/visitors?site_id=${encodeURIComponent(site)}`, { headers }),
      ]);
      if (!aggRes.ok) throw new Error(`Plausible HTTP ${aggRes.status}`);
      const agg = await aggRes.json();
      const liveVisitors = rtRes.ok ? await rtRes.json() : 0;
      return {
        configured: true,
        provider: 'Plausible',
        site,
        liveVisitors: Number(liveVisitors) || 0,
        visitorsToday: agg.results?.visitors?.value ?? 0,
        pageviewsToday: agg.results?.pageviews?.value ?? 0,
      };
    }

    if (datafastKey) {
      const res = await fetch('https://datafa.st/api/v1/analytics/overview', {
        headers: { Authorization: `Bearer ${datafastKey}` },
      });
      if (!res.ok) throw new Error(`DataFast HTTP ${res.status}`);
      const json = await res.json();
      return {
        configured: true,
        provider: 'DataFast',
        site: site || 'Connected site',
        liveVisitors: json.realtimeVisitors ?? 0,
        visitorsToday: json.visitors ?? 0,
        pageviewsToday: json.pageviews ?? 0,
      };
    }

    return {
      configured: false,
      provider: 'Plausible',
      site,
      message: 'Enter your Plausible Site ID (e.g. example.com).',
    };
  }

  async getRevenue() {
    const stripeKey = this.storage.getSecret('stripe');
    const gumroadKey = this.storage.getSecret('gumroad');

    if (!stripeKey && !gumroadKey) {
      return {
        configured: false,
        message: 'Add a Stripe or Gumroad API key in Settings to view live sales and net balance.',
      };
    }

    const out = {
      configured: true,
      stripe: null,
      gumroad: null,
    };

    if (stripeKey) {
      const headers = { Authorization: `Bearer ${stripeKey}` };
      const startOfDay = Math.floor(new Date().setHours(0, 0, 0, 0) / 1000);
      const [balRes, chgRes] = await Promise.all([
        fetch('https://api.stripe.com/v1/balance', { headers }),
        fetch(`https://api.stripe.com/v1/charges?created[gte]=${startOfDay}&limit=50`, { headers }),
      ]);
      if (!balRes.ok) throw new Error(`Stripe HTTP ${balRes.status}`);
      const bal = await balRes.json();
      const charges = chgRes.ok ? await chgRes.json() : { data: [] };
      const paid = (charges.data || []).filter((c) => c.paid && !c.refunded);
      const grossCents = paid.reduce((s, c) => s + (c.amount || 0), 0);
      const availCents = (bal.available || []).reduce((s, b) => s + (b.amount || 0), 0);
      out.stripe = {
        salesCount: paid.length,
        grossUsd: grossCents / 100,
        estNetUsd: (grossCents * 0.968) / 100,
        balanceUsd: availCents / 100,
      };
    }

    if (gumroadKey) {
      const todayIso = new Date().toISOString().slice(0, 10);
      const res = await fetch(
        `https://api.gumroad.com/v2/sales?access_token=${encodeURIComponent(gumroadKey)}&after=${todayIso}`
      );
      if (!res.ok) throw new Error(`Gumroad HTTP ${res.status}`);
      const json = await res.json();
      const sales = json.sales || [];
      const grossCents = sales.reduce((s, x) => s + Number(x.price || 0), 0);
      const feeCents = sales.reduce((s, x) => s + Number(x.gumroad_fee || 0), 0);
      out.gumroad = {
        salesCount: sales.length,
        grossUsd: grossCents / 100,
        estNetUsd: (grossCents - feeCents) / 100,
      };
    }

    return out;
  }
}

module.exports = { SpecialistService };
