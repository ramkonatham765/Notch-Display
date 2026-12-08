/**
 * Local persistence layer using electron-store for settings/state,
 * SQLite (better-sqlite3 with safe JSON fallback) for screen time, clipboard, and water logs,
 * and Electron safeStorage for encrypted API keys (Plausible, DataFast, Stripe, Gumroad).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { app, safeStorage } = require('electron');
const Store = require('electron-store');
const { ALL_TOOL_IDS, DEFAULT_CURRENCY_RATES } = require('./logic');

class StorageService {
  constructor() {
    const userDataDir = app ? app.getPath('userData') : path.join(__dirname, '..', '.data');
    if (!fs.existsSync(userDataDir)) {
      fs.mkdirSync(userDataDir, { recursive: true });
    }
    this.userDataDir = userDataDir;

    this.store = new Store({
      name: 'notchbar-config',
      defaults: {
        compactDisplay: 'eye-only', // 'eye-only' | 'battery-time'
        hotkey: 'Alt+V',
        startWithWindows: false,
        hideOnFullscreen: true,
        monitorIndex: 0,
        accentColor: '#38BDF8',
        animationIntensity: 'full', // 'full' | 'subtle' | 'reduced'
        enabledTools: ALL_TOOL_IDS,
        activeTool: 'home',
        notificationAllowDenyMode: 'deny', // 'deny' | 'allow'
        notificationFilterList: [],
        weatherCity: '',
        weatherUnit: 'C',
        worldClocks: [
          { id: 'local', city: 'Local', timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' },
          { id: 'nyc', city: 'New York', timeZone: 'America/New_York' },
          { id: 'lon', city: 'London', timeZone: 'Europe/London' },
          { id: 'tok', city: 'Tokyo', timeZone: 'Asia/Tokyo' },
        ],
        links: [
          { id: 'gh', title: 'GitHub', url: 'https://github.com' },
          { id: 'yt', title: 'YouTube', url: 'https://youtube.com' },
          { id: 'so', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
          { id: 'gm', title: 'Gmail', url: 'https://mail.google.com' },
        ],
        notes: [
          {
            id: 'welcome-note',
            title: 'Launch Checklist',
            pinned: true,
            body: 'Quick notes save automatically inside your top notch.',
            checklist: [
              { id: 'c1', text: 'Grant Windows notification access', done: false },
              { id: 'c2', text: 'Set your daily water goal', done: false },
            ],
            updatedAt: Date.now(),
          },
        ],
        calendarEvents: [],
        icsSubscriptions: [],
        alarms: [],
        screenTimeDailyLimitMin: 360,
        waterSettings: {
          enabled: true,
          intervalMinutes: 45,
          dailyGoalGlasses: 8,
        },
        timerState: {
          mode: 'pomodoro',
          phase: 'focus',
          focusMinutes: 25,
          breakMinutes: 5,
          sessionIndex: 1,
          totalSessions: 4,
          remainingSeconds: 25 * 60,
          elapsedSeconds: 0,
          running: false,
          showInNotch: true,
        },
        messageBanner: {
          text: '',
          color: 'aurora',
          motion: 'marquee',
          pinned: false,
        },
        cachedCurrencyRates: {
          updatedAt: 0,
          rates: DEFAULT_CURRENCY_RATES,
        },
        encryptedKeys: {},
        analyticsSite: '',
      },
    });

    this.db = null;
    this.jsonFallbackPath = path.join(userDataDir, 'notchbar-records.json');
    this.jsonRecords = {
      screenTime: {}, // { '2026-12-08': { 'Code.exe': 120 } }
      clipboard: [],
      waterLog: {}, // { '2026-12-08': 3 }
      recentUnits: [],
    };
    this._initSqlite();
  }

  _initSqlite() {
    try {
      const Database = require('better-sqlite3');
      const dbPath = path.join(this.userDataDir, 'notchbar.db');
      this.db = new Database(dbPath);
      this.db.pragma('journal_mode = WAL');
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS screen_time (
          day TEXT NOT NULL,
          app_name TEXT NOT NULL,
          seconds INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (day, app_name)
        );
        CREATE TABLE IF NOT EXISTS clipboard_items (
          id TEXT PRIMARY KEY,
          kind TEXT NOT NULL,
          content TEXT NOT NULL,
          image_data TEXT,
          source_app TEXT,
          pinned INTEGER NOT NULL DEFAULT 0,
          created_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS water_log (
          day TEXT PRIMARY KEY,
          glasses INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS unit_history (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          summary TEXT NOT NULL,
          created_at INTEGER NOT NULL
        );
      `);
    } catch (err) {
      // Fallback gracefully if better-sqlite3 was not rebuilt for current Electron ABI yet
      console.warn('[Storage] SQLite unavailable, using JSON persistence:', err.message);
      this.db = null;
      if (fs.existsSync(this.jsonFallbackPath)) {
        try {
          this.jsonRecords = JSON.parse(fs.readFileSync(this.jsonFallbackPath, 'utf8'));
        } catch {
          // Keep defaults
        }
      }
    }
  }

  _saveJsonFallback() {
    if (this.db) return;
    try {
      fs.writeFileSync(this.jsonFallbackPath, JSON.stringify(this.jsonRecords, null, 2));
    } catch (err) {
      console.error('[Storage] JSON fallback write failed:', err.message);
    }
  }

  getSettings() {
    return {
      compactDisplay: this.store.get('compactDisplay'),
      hotkey: this.store.get('hotkey'),
      startWithWindows: this.store.get('startWithWindows'),
      hideOnFullscreen: this.store.get('hideOnFullscreen'),
      monitorIndex: this.store.get('monitorIndex'),
      accentColor: this.store.get('accentColor'),
      animationIntensity: this.store.get('animationIntensity'),
      enabledTools: this.store.get('enabledTools'),
      activeTool: this.store.get('activeTool'),
      notificationAllowDenyMode: this.store.get('notificationAllowDenyMode'),
      notificationFilterList: this.store.get('notificationFilterList'),
      weatherCity: this.store.get('weatherCity'),
      weatherUnit: this.store.get('weatherUnit'),
      screenTimeDailyLimitMin: this.store.get('screenTimeDailyLimitMin'),
      waterSettings: this.store.get('waterSettings'),
      analyticsSite: this.store.get('analyticsSite'),
      keyStatus: {
        plausible: Boolean(this.getSecret('plausible')),
        datafast: Boolean(this.getSecret('datafast')),
        stripe: Boolean(this.getSecret('stripe')),
        gumroad: Boolean(this.getSecret('gumroad')),
      },
    };
  }

  updateSettings(patch) {
    for (const [k, v] of Object.entries(patch || {})) {
      if (k !== 'encryptedKeys' && k !== 'keyStatus') {
        this.store.set(k, v);
      }
    }
    return this.getSettings();
  }

  setSecret(name, plainValue) {
    const keys = { ...(this.store.get('encryptedKeys') || {}) };
    if (!plainValue) {
      delete keys[name];
      this.store.set('encryptedKeys', keys);
      return true;
    }
    if (safeStorage && safeStorage.isEncryptionAvailable()) {
      const buf = safeStorage.encryptString(String(plainValue));
      keys[name] = { enc: true, data: buf.toString('base64') };
    } else {
      keys[name] = { enc: false, data: Buffer.from(String(plainValue), 'utf8').toString('base64') };
    }
    this.store.set('encryptedKeys', keys);
    return true;
  }

  getSecret(name) {
    const keys = this.store.get('encryptedKeys') || {};
    const entry = keys[name];
    if (!entry || !entry.data) return '';
    try {
      const buf = Buffer.from(entry.data, 'base64');
      if (entry.enc && safeStorage && safeStorage.isEncryptionAvailable()) {
        return safeStorage.decryptString(buf);
      }
      return buf.toString('utf8');
    } catch {
      return '';
    }
  }

  // Screen Time
  addScreenTimeSecond(day, appName) {
    if (this.db) {
      this.db
        .prepare(
          `INSERT INTO screen_time (day, app_name, seconds) VALUES (?, ?, 1)
           ON CONFLICT(day, app_name) DO UPDATE SET seconds = seconds + 1`
        )
        .run(day, appName);
    } else {
      if (!this.jsonRecords.screenTime[day]) this.jsonRecords.screenTime[day] = {};
      this.jsonRecords.screenTime[day][appName] =
        (this.jsonRecords.screenTime[day][appName] || 0) + 1;
      if ((this.jsonRecords.screenTime[day][appName] % 5) === 0) this._saveJsonFallback();
    }
  }

  getScreenTimeSummary(days = 7) {
    const today = new Date().toISOString().slice(0, 10);
    if (this.db) {
      const todayRows = this.db
        .prepare('SELECT app_name, seconds FROM screen_time WHERE day = ? ORDER BY seconds DESC')
        .all(today);
      const historyRows = this.db
        .prepare(
          'SELECT day, SUM(seconds) as total FROM screen_time GROUP BY day ORDER BY day DESC LIMIT ?'
        )
        .all(days);
      return {
        today,
        totalSecondsToday: todayRows.reduce((s, r) => s + r.seconds, 0),
        appsToday: todayRows,
        history: historyRows.reverse(),
      };
    }
    const map = this.jsonRecords.screenTime[today] || {};
    const appsToday = Object.entries(map)
      .map(([app_name, seconds]) => ({ app_name, seconds }))
      .sort((a, b) => b.seconds - a.seconds);
    const history = Object.entries(this.jsonRecords.screenTime)
      .slice(-days)
      .map(([day, apps]) => ({
        day,
        total: Object.values(apps).reduce((s, v) => s + v, 0),
      }));
    return {
      today,
      totalSecondsToday: appsToday.reduce((s, r) => s + r.seconds, 0),
      appsToday,
      history,
    };
  }

  // Clipboard History
  addClipboardItem(item) {
    if (this.db) {
      const existing = this.db
        .prepare('SELECT id FROM clipboard_items WHERE content = ? AND kind = ? LIMIT 1')
        .get(item.content, item.kind);
      if (existing) {
        this.db
          .prepare('UPDATE clipboard_items SET created_at = ? WHERE id = ?')
          .run(item.createdAt, existing.id);
      } else {
        this.db
          .prepare(
            `INSERT INTO clipboard_items (id, kind, content, image_data, source_app, pinned, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            item.id,
            item.kind,
            item.content,
            item.imageData || null,
            item.sourceApp || 'Windows',
            item.pinned ? 1 : 0,
            item.createdAt
          );
        // Trim unpinned beyond 80
        this.db
          .prepare(
            `DELETE FROM clipboard_items WHERE pinned = 0 AND id NOT IN (
               SELECT id FROM clipboard_items ORDER BY created_at DESC LIMIT 80
             )`
          )
          .run();
      }
      return this.getClipboardItems();
    }
    const idx = this.jsonRecords.clipboard.findIndex(
      (c) => c.content === item.content && c.kind === item.kind
    );
    if (idx >= 0) {
      this.jsonRecords.clipboard[idx].createdAt = item.createdAt;
    } else {
      this.jsonRecords.clipboard.unshift(item);
      if (this.jsonRecords.clipboard.length > 80) {
        this.jsonRecords.clipboard = this.jsonRecords.clipboard
          .filter((c, i) => c.pinned || i < 80);
      }
    }
    this._saveJsonFallback();
    return this.getClipboardItems();
  }

  getClipboardItems() {
    if (this.db) {
      return this.db
        .prepare(
          'SELECT id, kind, content, image_data as imageData, source_app as sourceApp, pinned, created_at as createdAt FROM clipboard_items ORDER BY pinned DESC, created_at DESC LIMIT 80'
        )
        .all()
        .map((r) => ({ ...r, pinned: Boolean(r.pinned) }));
    }
    return [...this.jsonRecords.clipboard].sort(
      (a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt
    );
  }

  toggleClipboardPin(id) {
    if (this.db) {
      this.db
        .prepare('UPDATE clipboard_items SET pinned = CASE WHEN pinned = 1 THEN 0 ELSE 1 END WHERE id = ?')
        .run(id);
      return this.getClipboardItems();
    }
    this.jsonRecords.clipboard = this.jsonRecords.clipboard.map((c) =>
      c.id === id ? { ...c, pinned: !c.pinned } : c
    );
    this._saveJsonFallback();
    return this.getClipboardItems();
  }

  deleteClipboardItem(id) {
    if (this.db) {
      this.db.prepare('DELETE FROM clipboard_items WHERE id = ?').run(id);
      return this.getClipboardItems();
    }
    this.jsonRecords.clipboard = this.jsonRecords.clipboard.filter((c) => c.id !== id);
    this._saveJsonFallback();
    return this.getClipboardItems();
  }

  // Water log
  getWaterCountToday() {
    const today = new Date().toISOString().slice(0, 10);
    if (this.db) {
      const row = this.db.prepare('SELECT glasses FROM water_log WHERE day = ?').get(today);
      return row ? row.glasses : 0;
    }
    return this.jsonRecords.waterLog[today] || 0;
  }

  incrementWaterToday() {
    const today = new Date().toISOString().slice(0, 10);
    if (this.db) {
      this.db
        .prepare(
          `INSERT INTO water_log (day, glasses) VALUES (?, 1)
           ON CONFLICT(day) DO UPDATE SET glasses = glasses + 1`
        )
        .run(today);
      return this.getWaterCountToday();
    }
    this.jsonRecords.waterLog[today] = (this.jsonRecords.waterLog[today] || 0) + 1;
    this._saveJsonFallback();
    return this.jsonRecords.waterLog[today];
  }

  addRecentUnit(summary) {
    if (this.db) {
      this.db
        .prepare('INSERT INTO unit_history (summary, created_at) VALUES (?, ?)')
        .run(summary, Date.now());
      return this.getRecentUnits();
    }
    this.jsonRecords.recentUnits.unshift({ summary, createdAt: Date.now() });
    this.jsonRecords.recentUnits = this.jsonRecords.recentUnits.slice(0, 10);
    this._saveJsonFallback();
    return this.getRecentUnits();
  }

  getRecentUnits() {
    if (this.db) {
      return this.db
        .prepare('SELECT id, summary, created_at as createdAt FROM unit_history ORDER BY id DESC LIMIT 10')
        .all();
    }
    return this.jsonRecords.recentUnits;
  }
}

module.exports = { StorageService };
