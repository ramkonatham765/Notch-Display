/**
 * Live PC System Telemetry (CPU, RAM, Disk, Network RX/TX, Wi-Fi) + real Windows volume control.
 */
'use strict';

const EventEmitter = require('events');
const { execFile } = require('child_process');
const si = require('systeminformation');

let loudness = null;
try {
  loudness = require('loudness');
} catch {
  loudness = null;
}

class SystemService extends EventEmitter {
  constructor() {
    super();
    this.history = {
      cpu: [],
      ram: [],
      disk: [],
      netDownKbps: [],
      netUpKbps: [],
    };
    this.latest = {
      cpu: 0,
      ram: 0,
      ramUsedGb: 0,
      ramTotalGb: 0,
      disk: 0,
      netDownKbps: 0,
      netUpKbps: 0,
      wifiSsid: 'Ethernet / Local',
      wifiSpeedMbps: 0,
      volume: 50,
      muted: false,
    };
    this._timer = null;
    this._wifiCounter = 0;
  }

  start() {
    this._poll();
    this._timer = setInterval(() => this._poll(), 1500);
  }

  stop() {
    if (this._timer) clearInterval(this._timer);
    this._timer = null;
  }

  _push(arr, val) {
    arr.push(val);
    if (arr.length > 40) arr.shift(); // ~60s window at 1.5s interval
  }

  async _poll() {
    try {
      const [load, mem, net, fsSize] = await Promise.all([
        si.currentLoad(),
        si.mem(),
        si.networkStats(),
        si.fsSize(),
      ]);

      const cpu = Math.round(load.currentLoad || 0);
      const ramUsed = mem.active || mem.used || 0;
      const ramTotal = mem.total || 1;
      const ram = Math.round((ramUsed / ramTotal) * 100);

      const mainDisk = Array.isArray(fsSize) && fsSize[0] ? fsSize[0] : { use: 0 };
      const disk = Math.round(mainDisk.use || 0);

      const primaryNet = Array.isArray(net)
        ? net.find((n) => n.operstate === 'up' && (n.rx_sec > 0 || n.tx_sec > 0)) || net[0]
        : null;
      const netDownKbps = primaryNet ? Math.max(0, Math.round((primaryNet.rx_sec || 0) / 1024)) : 0;
      const netUpKbps = primaryNet ? Math.max(0, Math.round((primaryNet.tx_sec || 0) / 1024)) : 0;

      this._push(this.history.cpu, cpu);
      this._push(this.history.ram, ram);
      this._push(this.history.disk, disk);
      this._push(this.history.netDownKbps, netDownKbps);
      this._push(this.history.netUpKbps, netUpKbps);

      this._wifiCounter += 1;
      let wifiSsid = this.latest.wifiSsid;
      let wifiSpeedMbps = this.latest.wifiSpeedMbps;
      if (this._wifiCounter % 8 === 1) {
        try {
          const wifi = await si.wifiConnections();
          if (Array.isArray(wifi) && wifi[0]) {
            wifiSsid = wifi[0].ssid || wifi[0].iface || 'Wi-Fi';
            wifiSpeedMbps = Math.round(wifi[0].txRate || 0);
          }
        } catch {
          // Desktop Ethernet or restricted Wi-Fi query
        }
      }

      const volState = await this.getVolume();

      this.latest = {
        cpu,
        ram,
        ramUsedGb: Number((ramUsed / 1073741824).toFixed(1)),
        ramTotalGb: Number((ramTotal / 1073741824).toFixed(1)),
        disk,
        netDownKbps,
        netUpKbps,
        wifiSsid,
        wifiSpeedMbps,
        volume: volState.volume,
        muted: volState.muted,
      };

      this.emit('update', { latest: this.latest, history: this.history });
    } catch {
      // Never crash telemetry loop
    }
  }

  async getVolume() {
    if (loudness) {
      try {
        const [volume, muted] = await Promise.all([loudness.getVolume(), loudness.getMuted()]);
        return { volume: Math.round(volume), muted: Boolean(muted) };
      } catch {
        // Fallback below
      }
    }
    return { volume: this.latest.volume, muted: this.latest.muted };
  }

  async setVolume(level) {
    const clamped = Math.max(0, Math.min(100, Math.round(Number(level))));
    if (loudness) {
      try {
        await loudness.setVolume(clamped);
        if (clamped > 0) await loudness.setMuted(false);
        this.latest.volume = clamped;
        this.latest.muted = false;
        this.emit('update', { latest: this.latest, history: this.history });
        return { volume: clamped, muted: false };
      } catch {
        // Fallback to PowerShell below
      }
    }
    this._runVolumePowerShell(clamped);
    this.latest.volume = clamped;
    return { volume: clamped, muted: this.latest.muted };
  }

  async setMuted(muted) {
    const nextMuted = Boolean(muted);
    if (loudness) {
      try {
        await loudness.setMuted(nextMuted);
        this.latest.muted = nextMuted;
        this.emit('update', { latest: this.latest, history: this.history });
        return { volume: this.latest.volume, muted: nextMuted };
      } catch {
        // Ignore
      }
    }
    if (process.platform === 'win32') {
      execFile(
        'powershell.exe',
        [
          '-NoProfile',
          '-Command',
          '(New-Object -ComObject WScript.Shell).SendKeys([char]173)',
        ],
        () => {}
      );
    }
    this.latest.muted = nextMuted;
    return { volume: this.latest.volume, muted: nextMuted };
  }

  _runVolumePowerShell(targetPct) {
    if (process.platform !== 'win32') return;
    const steps = Math.round(targetPct / 2);
    const script = `
      $w = New-Object -ComObject WScript.Shell;
      1..50 | ForEach-Object { $w.SendKeys([char]174) };
      1..${steps} | ForEach-Object { $w.SendKeys([char]175) }
    `;
    execFile('powershell.exe', ['-NoProfile', '-Command', script], () => {});
  }

  getSnapshot() {
    return { latest: this.latest, history: this.history };
  }
}

module.exports = { SystemService };
