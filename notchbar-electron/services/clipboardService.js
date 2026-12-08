/**
 * Real Clipboard monitor using Electron clipboard polling:
 * - Captures text, links, and images
 * - Skips password manager entries (ExcludeClipboardContentFromMonitorProcessing, etc.)
 * - Click to paste back into previous active window
 */
'use strict';

const EventEmitter = require('events');
const { clipboard, nativeImage } = require('electron');
const { isProtectedClipboardFormat } = require('./logic');

class ClipboardService extends EventEmitter {
  constructor(storage, windowsBridge, activeAppProvider) {
    super();
    this.storage = storage;
    this.windowsBridge = windowsBridge;
    this.activeAppProvider = activeAppProvider;
    this._timer = null;
    this._lastText = '';
    this._lastImgHash = '';
  }

  start() {
    try {
      this._lastText = clipboard.readText() || '';
    } catch {
      this._lastText = '';
    }
    this._timer = setInterval(() => this._poll(), 500);
  }

  stop() {
    if (this._timer) clearInterval(this._timer);
    this._timer = null;
  }

  _poll() {
    try {
      const formats = clipboard.availableFormats();
      if (isProtectedClipboardFormat(formats)) {
        return; // Password manager secret — do not record
      }

      const text = clipboard.readText();
      if (text && text !== this._lastText) {
        this._lastText = text;
        const isUrl = /^https?:\/\/\S+$/i.test(text.trim());
        const items = this.storage.addClipboardItem({
          id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: isUrl ? 'link' : 'text',
          content: text,
          sourceApp: this.activeAppProvider ? this.activeAppProvider() : 'Windows',
          pinned: false,
          createdAt: Date.now(),
        });
        this.emit('change', items);
        return;
      }

      if (formats.some((f) => f.includes('image'))) {
        const img = clipboard.readImage();
        if (!img.isEmpty()) {
          const dataUrl = img.resize({ width: 320 }).toDataURL();
          const sig = `${dataUrl.length}-${dataUrl.slice(-32)}`;
          if (sig !== this._lastImgHash) {
            this._lastImgHash = sig;
            const size = img.getSize();
            const items = this.storage.addClipboardItem({
              id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              kind: 'image',
              content: `Screenshot (${size.width}×${size.height})`,
              imageData: dataUrl,
              sourceApp: this.activeAppProvider ? this.activeAppProvider() : 'Windows',
              pinned: false,
              createdAt: Date.now(),
            });
            this.emit('change', items);
          }
        }
      }
    } catch {
      // Ignore transient clipboard lock while another Windows process owns clipboard
    }
  }

  async copyAndPaste(item) {
    if (!item) return false;
    try {
      if (item.kind === 'image' && item.imageData) {
        const img = nativeImage.createFromDataURL(item.imageData);
        clipboard.writeImage(img);
      } else {
        this._lastText = item.content;
        clipboard.writeText(item.content);
      }
      this.windowsBridge.sendPaste();
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = { ClipboardService };
