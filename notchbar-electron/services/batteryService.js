/**
 * Live battery telemetry via Electron powerMonitor + systeminformation.
 * Handles desktop PCs without a battery gracefully.
 */
'use strict';

const EventEmitter = require('events');
const { powerMonitor } = require('electron');
const si = require('systeminformation');

class BatteryService extends EventEmitter {
  constructor() {
    super();
    this.state = {
      hasBattery: true,
      percent: 100,
      charging: false,
      timeRemainingMin: null,
      acConnected: true,
    };
    this._timer = null;
    this._lowNotified = false;
    this._fullNotified = false;
  }

  start() {
    this._poll();
    this._timer = setInterval(() => this._poll(), 15000);

    if (powerMonitor) {
      powerMonitor.on('on-ac', () => {
        this._poll(true);
      });
      powerMonitor.on('on-battery', () => {
        this._poll(false);
      });
    }
  }

  stop() {
    if (this._timer) clearInterval(this._timer);
    this._timer = null;
  }

  async _poll(acHint) {
    try {
      const b = await si.battery();
      const prevCharging = this.state.charging;
      const hasBattery = Boolean(b.hasBattery);
      const percent = hasBattery ? Math.max(0, Math.min(100, Math.round(b.percent))) : 100;
      const charging = hasBattery
        ? typeof acHint === 'boolean'
          ? acHint
          : Boolean(b.isCharging || b.acConnected)
        : true;

      this.state = {
        hasBattery,
        percent,
        charging,
        timeRemainingMin: b.timeRemaining && b.timeRemaining > 0 ? Math.round(b.timeRemaining) : null,
        acConnected: Boolean(b.acConnected || charging),
      };

      this.emit('update', this.state);

      if (hasBattery && charging && !prevCharging) {
        this.emit('event', { kind: 'charging', state: this.state });
      }
      if (hasBattery && charging && percent >= 100 && !this._fullNotified) {
        this._fullNotified = true;
        this.emit('event', { kind: 'fullBattery', state: this.state });
      } else if (percent < 98) {
        this._fullNotified = false;
      }

      if (hasBattery && !charging && percent < 15 && !this._lowNotified) {
        this._lowNotified = true;
        this.emit('event', { kind: 'lowBattery', state: this.state });
      } else if (percent >= 18 || charging) {
        this._lowNotified = false;
      }
    } catch (err) {
      this.emit('update', this.state);
    }
  }

  getState() {
    return this.state;
  }
}

module.exports = { BatteryService };
