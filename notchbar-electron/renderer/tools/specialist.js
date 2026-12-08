/**
 * Specialist tools (3): AI Coding (~/.claude/projects & ~/.codex/sessions), Analytics (Plausible/DataFast), Revenue (Stripe/Gumroad).
 */
'use strict';

window.NotchTools = window.NotchTools || {};

function escS(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

window.NotchTools.aicoding = async (root) => {
  const stats = await window.notchAPI.getAiCoding();
  root.innerHTML = `
    <div class="bento-grid">
      <div class="card">
        <div class="card-label">Total Tokens (Local Logs)</div>
        <div class="big-num">${stats.totalTokens.toLocaleString()}</div>
        <div style="font-size:11px;color:#94a3b8;margin-top:6px">In: ${stats.inputTokens.toLocaleString()} · Out: ${stats.outputTokens.toLocaleString()}</div>
      </div>
      <div class="card">
        <div class="card-label">Messages & Active Streak</div>
        <div class="big-num">${stats.messages} msgs</div>
        <div style="font-size:11px;color:#34d399;margin-top:6px">${stats.streakDays} active day(s)</div>
      </div>
      <div class="card">
        <div class="card-label">Est. API Cost</div>
        <div class="big-num">$${stats.estCostUsd.toFixed(2)}</div>
        <div style="font-size:10px;color:#64748b;margin-top:6px">Scanned ${stats.filesScanned} JSONL files</div>
      </div>
    </div>
    <div class="card" style="margin-top:10px;font-size:11px;color:#94a3b8">
      Sources: <code>${escS(stats.claudeDir)}</code> &amp; <code>${escS(stats.codexDir)}</code>
    </div>
  `;
};

window.NotchTools.analytics = async (root) => {
  const settings = await window.notchAPI.getSettings();
  root.innerHTML = `
    <div class="row" style="margin-bottom:10px">
      <input id="siteIdInp" value="${escS(settings.analyticsSite || '')}" placeholder="Plausible Site ID (e.g. mysite.com)" style="flex:1" />
      <button id="fetchAnaBtn" class="btn-primary">Refresh</button>
      <button id="openSetAna" class="btn-ghost">API Keys</button>
    </div>
    <div id="anaBody" class="card">Loading site analytics...</div>
  `;
  root.querySelector('#openSetAna').onclick = () => window.notchAPI.openSettings();
  const load = async (site) => {
    const body = root.querySelector('#anaBody');
    try {
      const data = await window.notchAPI.getAnalytics(site);
      if (!data.configured) {
        body.innerHTML = `<div style="color:#94a3b8;font-size:12px">${escS(data.message)}</div>`;
        return;
      }
      body.innerHTML = `
        <div class="bento-grid">
          <div><div class="card-label">Live Visitors (${escS(data.provider)})</div><div class="big-num" style="color:#34d399">${data.liveVisitors}</div></div>
          <div><div class="card-label">Visitors Today</div><div class="big-num">${data.visitorsToday}</div></div>
          <div><div class="card-label">Pageviews Today</div><div class="big-num">${data.pageviewsToday}</div></div>
        </div>
      `;
    } catch (err) {
      body.innerHTML = `<div style="color:#f87171;font-size:12px">Analytics error: ${escS(err.message)}</div>`;
    }
  };
  root.querySelector('#fetchAnaBtn').onclick = () => load(root.querySelector('#siteIdInp').value);
  load();
};

window.NotchTools.revenue = async (root) => {
  root.innerHTML = `<div class="card">Loading Stripe / Gumroad revenue...</div>`;
  try {
    const rev = await window.notchAPI.getRevenue();
    if (!rev.configured) {
      root.innerHTML = `
        <div class="card between">
          <span style="font-size:12px;color:#94a3b8">${escS(rev.message)}</span>
          <button id="openSetRev" class="btn-primary">Configure Encrypted Keys</button>
        </div>
      `;
      root.querySelector('#openSetRev').onclick = () => window.notchAPI.openSettings();
      return;
    }
    root.innerHTML = `
      <div class="bento-grid">
        ${
          rev.stripe
            ? `<div class="card"><div class="card-label">Stripe Today</div><div class="big-num">$${rev.stripe.estNetUsd.toFixed(2)}</div><div style="font-size:11px;color:#94a3b8">${rev.stripe.salesCount} sales · Balance $${rev.stripe.balanceUsd.toFixed(2)}</div></div>`
            : ''
        }
        ${
          rev.gumroad
            ? `<div class="card"><div class="card-label">Gumroad Today</div><div class="big-num">$${rev.gumroad.estNetUsd.toFixed(2)}</div><div style="font-size:11px;color:#94a3b8">${rev.gumroad.salesCount} sales · Gross $${rev.gumroad.grossUsd.toFixed(2)}</div></div>`
            : ''
        }
      </div>
    `;
  } catch (err) {
    root.innerHTML = `<div class="card" style="color:#f87171">Revenue error: ${escS(err.message)}</div>`;
  }
};
