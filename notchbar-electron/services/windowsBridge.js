/**
 * Spawns and communicates with native-helper/bin/NotchBarHelper.exe
 * for Windows WinRT UserNotificationListener, System Media Transport Controls (SMTC),
 * fullscreen window detection, and Ctrl+V paste simulation.
 * Falls back cleanly to PowerShell / guidance when the C# binary isn't built yet.
 */
'use strict';

const EventEmitter = require('events');
const fs = require('fs');
const path = require('path');
const { spawn, execFile } = require('child_process');

class WindowsBridge extends EventEmitter {
  constructor() {
    super();
    this.proc = null;
    this.buffer = '';
    this.notificationStatus = {
      status: 'Checking',
      allowed: false,
      helperPresent: false,
    };
    this.media = {
      hasMedia: false,
      title: '',
      artist: '',
      album: '',
      isPlaying: false,
      appId: '',
      thumbnailBase64: '',
    };
    this._stopped = false;
  }

  _resolveHelperPath() {
    const devPath = path.join(__dirname, '..', 'native-helper', 'bin', 'NotchBarHelper.exe');
    const prodPath = path.join(process.resourcesPath || '', 'native-helper', 'bin', 'NotchBarHelper.exe');
    if (fs.existsSync(prodPath)) return prodPath;
    if (fs.existsSync(devPath)) return devPath;
    return null;
  }

  start() {
    this._stopped = false;
    if (process.platform !== 'win32') {
      this.notificationStatus = {
        status: 'NonWindowsHost',
        allowed: false,
        helperPresent: false,
      };
      return;
    }

    const exePath = this._resolveHelperPath();
    if (!exePath) {
      this.notificationStatus = {
        status: 'HelperNotBuilt',
        allowed: false,
        helperPresent: false,
      };
      this.emit('notificationStatus', this.notificationStatus);
      return;
    }

    this.notificationStatus.helperPresent = true;
    this._spawn(exePath);
  }

  _spawn(exePath) {
    try {
      this.proc = spawn(exePath, [], {
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      this.proc.stdout.on('data', (chunk) => {
        this.buffer += chunk.toString('utf8');
        let nlIdx;
        while ((nlIdx = this.buffer.indexOf('\n')) !== -1) {
          const line = this.buffer.slice(0, nlIdx).trim();
          this.buffer = this.buffer.slice(nlIdx + 1);
          if (!line) continue;
          try {
            const msg = JSON.parse(line);
            this._handleMessage(msg);
          } catch {
            // Ignore partial JSON line
          }
        }
      });

      this.proc.on('exit', () => {
        this.proc = null;
        if (!this._stopped) {
          setTimeout(() => {
            const resolved = this._resolveHelperPath();
            if (resolved && !this._stopped) this._spawn(resolved);
          }, 4000);
        }
      });
    } catch (err) {
      this.notificationStatus = {
        status: 'LaunchFailed',
        allowed: false,
        helperPresent: false,
        error: err.message,
      };
    }
  }

  _handleMessage(msg) {
    if (msg.type === 'notificationStatus') {
      this.notificationStatus = {
        ...this.notificationStatus,
        status: msg.status,
        allowed: Boolean(msg.allowed),
        error: msg.error,
      };
      this.emit('notificationStatus', this.notificationStatus);
    } else if (msg.type === 'notification') {
      this.emit('notification', msg);
    } else if (msg.type === 'media') {
      this.media = msg;
      this.emit('media', msg);
    } else if (msg.type === 'fullscreen') {
      this.emit('fullscreen', Boolean(msg.active));
    }
  }

  sendCommand(obj) {
    if (this.proc && this.proc.stdin && !this.proc.stdin.destroyed) {
      this.proc.stdin.write(`${JSON.stringify(obj)}\n`);
      return true;
    }
    return false;
  }

  mediaControl(action) {
    if (this.sendCommand({ action })) return true;
    if (process.platform === 'win32') {
      // Fallback hardware media key simulation if helper exe is not built
      const vk = action === 'playPause' ? 179 : action === 'next' ? 176 : 177;
      execFile(
        'powershell.exe',
        ['-NoProfile', '-Command', `(New-Object -ComObject WScript.Shell).SendKeys([char]${vk})`],
        () => {}
      );
    }
    return true;
  }

  dismissNotification(id) {
    this.sendCommand({ action: 'dismissNotification', id });
  }

  requestNotificationAccess() {
    this.sendCommand({ action: 'requestAccess' });
  }

  sendPaste() {
    if (this.sendCommand({ action: 'paste' })) return;
    if (process.platform === 'win32') {
      execFile(
        'powershell.exe',
        [
          '-NoProfile',
          '-Command',
          'Start-Sleep -Milliseconds 70; (New-Object -ComObject WScript.Shell).SendKeys("^v")',
        ],
        () => {}
      );
    }
  }

  stop() {
    this._stopped = true;
    if (this.proc) {
      try {
        this.proc.kill();
      } catch {
        // Ignore
      }
      this.proc = null;
    }
  }
}

module.exports = { WindowsBridge };
