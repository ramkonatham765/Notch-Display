/**
 * Tracks active foreground application every second via active-win
 * and stores per-app daily usage in SQLite via StorageService.
 */
'use strict';

const EventEmitter = require('events');

let activeWin = null;
try {
  activeWin = require('active-win');
} catch {
  activeWin = null;
}

class ScreenTimeService extends EventEmitter {
  constructor(storage) {
    super();
    this.storage = storage;
    this._timer = null;
    this._limitNudgedDay = '';
    this.currentApp = 'Desktop';
  }

  start() {
    this._timer = setInterval(() => this._tick(), 1000);
  }

  stop() {
    if (this._timer) clearInterval(this._timer);
    this._timer = null;
  }

  async _tick() {
    try {
      let appName = 'Windows Desktop';
      if (activeWin) {
        const win = await activeWin();
        if (win && win.owner && win.owner.name) {
          appName = win.owner.name.replace(/\.exe$/i, '');
        }
      }
      this.currentApp = appName;
      const day = new Date().toISOString().slice(0, 10);
      this.storage.addScreenTimeSecond(day, appName);

      const summary = this.storage.getScreenTimeSummary(7);
      const limitMin = this.storage.store.get('screenTimeDailyLimitMin') || 0;
      if (
        limitMin > 0 &&
        summary.totalSecondsToday >= limitMin * 60 &&
        this._limitNudgedDay !== day
      ) {
        this._limitNudgedDay = day;
        this.emit('limitReached', {
          totalMinutes: Math.round(summary.totalSecondsToday / 60),
          limitMin,
        });
      }
    } catch {
      // Never throw on restricted UAC/lock-screen windows
    }
  }
}

module.exports = { ScreenTimeService };
