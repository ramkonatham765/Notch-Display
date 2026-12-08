/**
 * System Tray manager for NotchBar with Show/Hide, Compact Display mode,
 * Settings, Start with Windows, and Quit.
 */
'use strict';

const path = require('path');
const { Menu, Tray, nativeImage } = require('electron');

class TrayManager {
  constructor({ storage, onToggleVisibility, onOpenSettings, onSetCompactDisplay, onSetStartup, onQuit }) {
    this.storage = storage;
    this.onToggleVisibility = onToggleVisibility;
    this.onOpenSettings = onOpenSettings;
    this.onSetCompactDisplay = onSetCompactDisplay;
    this.onSetStartup = onSetStartup;
    this.onQuit = onQuit;
    this.tray = null;
  }

  init() {
    const iconPath = path.join(__dirname, '..', 'assets', 'tray-icon.png');
    const icon = nativeImage.createFromPath(iconPath);
    this.tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);
    this.tray.setToolTip('NotchBar — Dynamic Eye Notch & 18 Tools');
    this.tray.on('click', () => this.onToggleVisibility());
    this.refreshMenu();
  }

  refreshMenu(visible = true) {
    if (!this.tray) return;
    const settings = this.storage.getSettings();
    const menu = Menu.buildFromTemplate([
      {
        label: visible ? 'Hide NotchBar' : 'Show NotchBar',
        click: () => this.onToggleVisibility(),
      },
      {
        label: 'Compact Display',
        submenu: [
          {
            label: 'Eye Notch Only',
            type: 'radio',
            checked: settings.compactDisplay === 'eye-only',
            click: () => this.onSetCompactDisplay('eye-only'),
          },
          {
            label: 'Battery + Time',
            type: 'radio',
            checked: settings.compactDisplay === 'battery-time',
            click: () => this.onSetCompactDisplay('battery-time'),
          },
        ],
      },
      { type: 'separator' },
      {
        label: 'Start with Windows',
        type: 'checkbox',
        checked: Boolean(settings.startWithWindows),
        click: (item) => this.onSetStartup(Boolean(item.checked)),
      },
      {
        label: 'Settings...',
        click: () => this.onOpenSettings(),
      },
      { type: 'separator' },
      {
        label: 'Quit NotchBar',
        click: () => this.onQuit(),
      },
    ]);
    this.tray.setContextMenu(menu);
  }

  destroy() {
    if (this.tray) {
      this.tray.destroy();
      this.tray = null;
    }
  }
}

module.exports = { TrayManager };
