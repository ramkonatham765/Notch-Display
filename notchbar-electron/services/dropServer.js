/**
 * Local-network-only Vayli Drop transfer server using Express + ws + qrcode.
 * Phone scans QR code on local Wi-Fi to upload/download files directly with optional PIN.
 */
'use strict';

const EventEmitter = require('events');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { app } = require('electron');
const express = require('express');
const QRCode = require('qrcode');
const { WebSocketServer } = require('ws');

class DropServer extends EventEmitter {
  constructor() {
    super();
    const baseDir = app ? app.getPath('downloads') : os.tmpdir();
    this.inboxDir = path.join(baseDir, 'NotchBar Drop');
    if (!fs.existsSync(this.inboxDir)) {
      fs.mkdirSync(this.inboxDir, { recursive: true });
    }
    this.pinEnabled = true;
    this.pin = String(Math.floor(1000 + Math.random() * 9000));
    this.sharedFiles = []; // { id, name, path, size }
    this.receivedFiles = [];
    this.port = 0;
    this.server = null;
    this.wss = null;
  }

  _getLanIp() {
    const nets = os.networkInterfaces();
    for (const ifaceList of Object.values(nets)) {
      for (const iface of ifaceList || []) {
        if (iface.family === 'IPv4' && !iface.internal) {
          return iface.address;
        }
      }
    }
    return '127.0.0.1';
  }

  async start() {
    if (this.server) return this.getStatus();

    const expressApp = express();
    expressApp.use(express.json({ limit: '50mb' }));
    expressApp.use(express.raw({ type: 'application/octet-stream', limit: '250mb' }));

    const checkPin = (req, res, next) => {
      if (!this.pinEnabled) return next();
      const supplied = req.headers['x-drop-pin'] || req.query.pin;
      if (String(supplied) !== this.pin) {
        return res.status(401).json({ error: 'Invalid PIN' });
      }
      return next();
    };

    expressApp.get('/', (_req, res) => {
      res.type('html').send(this._renderMobileHtml());
    });

    expressApp.get('/api/files', checkPin, (_req, res) => {
      res.json({
        shared: this.sharedFiles.map((f) => ({ id: f.id, name: f.name, size: f.size })),
        received: this.receivedFiles.map((f) => ({ id: f.id, name: f.name, size: f.size })),
      });
    });

    expressApp.get('/api/download/:id', checkPin, (req, res) => {
      const file = this.sharedFiles.find((f) => f.id === req.params.id);
      if (!file || !fs.existsSync(file.path)) {
        return res.status(404).send('File not found');
      }
      return res.download(file.path, file.name);
    });

    expressApp.post('/api/upload', checkPin, (req, res) => {
      try {
        const rawName = String(req.headers['x-file-name'] || `upload-${Date.now()}.bin`);
        const safeName = path.basename(decodeURIComponent(rawName)).replace(/[^\w.\-() ]+/g, '_');
        const dest = path.join(this.inboxDir, safeName);
        fs.writeFileSync(dest, req.body);
        const stat = fs.statSync(dest);
        const entry = {
          id: `rx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: safeName,
          path: dest,
          size: stat.size,
          receivedAt: Date.now(),
        };
        this.receivedFiles.unshift(entry);
        this._broadcast({ type: 'received', file: entry });
        this.emit('fileReceived', entry);
        res.json({ ok: true, file: entry });
      } catch (err) {
        res.status(500).json({ error: err.message });
      }
    });

    this.server = http.createServer(expressApp);
    this.wss = new WebSocketServer({ server: this.server });

    await new Promise((resolve) => {
      this.server.listen(0, '0.0.0.0', () => {
        this.port = this.server.address().port;
        resolve();
      });
    });

    return this.getStatus();
  }

  _broadcast(payload) {
    if (!this.wss) return;
    const text = JSON.stringify(payload);
    for (const client of this.wss.clients) {
      if (client.readyState === 1) client.send(text);
    }
  }

  addSharedFile(filePath) {
    if (!fs.existsSync(filePath)) return this.sharedFiles;
    const stat = fs.statSync(filePath);
    const entry = {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: path.basename(filePath),
      path: filePath,
      size: stat.size,
    };
    this.sharedFiles.unshift(entry);
    this._broadcast({ type: 'shared', file: entry });
    return this.sharedFiles;
  }

  setPinConfig({ enabled, pin }) {
    if (typeof enabled === 'boolean') this.pinEnabled = enabled;
    if (pin && /^\d{4,8}$/.test(String(pin))) this.pin = String(pin);
    return this.getStatus();
  }

  regeneratePin() {
    this.pin = String(Math.floor(1000 + Math.random() * 9000));
    return this.getStatus();
  }

  async getStatus() {
    const ip = this._getLanIp();
    const url = this.port ? `http://${ip}:${this.port}` : '';
    const qrDataUrl = url
      ? await QRCode.toDataURL(url, {
          margin: 1,
          width: 180,
          color: { dark: '#FFFFFF', light: '#000000' },
        })
      : '';
    return {
      running: Boolean(this.server),
      url,
      pinEnabled: this.pinEnabled,
      pin: this.pin,
      qrDataUrl,
      inboxDir: this.inboxDir,
      sharedFiles: this.sharedFiles,
      receivedFiles: this.receivedFiles,
    };
  }

  stop() {
    if (this.wss) {
      this.wss.close();
      this.wss = null;
    }
    if (this.server) {
      this.server.close();
      this.server = null;
    }
  }

  _renderMobileHtml() {
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>NotchBar Drop</title>
<style>
  body { margin: 0; font-family: system-ui, sans-serif; background: #000; color: #fff; padding: 20px; }
  .card { background: #111114; border: 1px solid rgba(255,255,255,0.12); border-radius: 16px; padding: 16px; margin-bottom: 14px; }
  input, button { font: inherit; border-radius: 10px; border: 1px solid rgba(255,255,255,0.15); padding: 10px 14px; }
  input { background: #09090b; color: #fff; width: 100%; box-sizing: border-box; margin-bottom: 10px; }
  button { background: #fff; color: #000; font-weight: 600; cursor: pointer; }
  a { color: #38bdf8; text-decoration: none; display: block; padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.08); }
</style>
</head>
<body>
  <h2>NotchBar Drop (Local Wi-Fi)</h2>
  <div class="card">
    <label>PIN (if enabled)</label>
    <input id="pin" type="password" placeholder="4-digit PIN" />
    <button onclick="loadFiles()">Connect & Refresh</button>
  </div>
  <div class="card">
    <h3>Send file to PC</h3>
    <input id="fileInput" type="file" multiple />
    <button onclick="upload()">Send to PC</button>
    <p id="status" style="color:#94a3b8;font-size:13px"></p>
  </div>
  <div class="card">
    <h3>Files from PC</h3>
    <div id="list">Connect above to view shared files.</div>
  </div>
  <script>
    async function loadFiles() {
      const pin = document.getElementById('pin').value;
      const res = await fetch('/api/files', { headers: { 'x-drop-pin': pin } });
      if (!res.ok) { document.getElementById('list').textContent = 'Incorrect PIN'; return; }
      const data = await res.json();
      document.getElementById('list').innerHTML = data.shared.length
        ? data.shared.map(f => '<a href="/api/download/' + f.id + '?pin=' + encodeURIComponent(pin) + '">' + f.name + ' (' + Math.round(f.size/1024) + ' KB)</a>').join('')
        : 'No files shared from PC yet.';
    }
    async function upload() {
      const pin = document.getElementById('pin').value;
      const files = document.getElementById('fileInput').files;
      const status = document.getElementById('status');
      for (const f of files) {
        status.textContent = 'Sending ' + f.name + '...';
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'x-drop-pin': pin, 'x-file-name': encodeURIComponent(f.name), 'Content-Type': 'application/octet-stream' },
          body: await f.arrayBuffer()
        });
        status.textContent = res.ok ? 'Sent ' + f.name + '!' : 'Failed (check PIN)';
      }
      loadFiles();
    }
  </script>
</body>
</html>`;
  }
}

module.exports = { DropServer };
