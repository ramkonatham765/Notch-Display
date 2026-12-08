/**
 * Dedicated Settings BrowserWindow (pure dark #000000 theme, secure preload).
 */
'use strict';

const path = require('path');
const { BrowserWindow } = require('electron');

let settingsWin = null;

function openSettingsWindow() {
  if (settingsWin && !settingsWin.isDestroyed()) {
    settingsWin.show();
    settingsWin.focus();
    return settingsWin;
  }

  settingsWin = new BrowserWindow({
    width: 780,
    height: 640,
    minWidth: 660,
    minHeight: 520,
    title: 'NotchBar Settings',
    backgroundColor: '#000000',
    icon: path.join(__dirname, '..', 'assets', 'icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  settingsWin.loadFile(path.join(__dirname, '..', 'renderer', 'settings.html'));
  settingsWin.on('closed', () => {
    settingsWin = null;
  });
  return settingsWin;
}

function getSettingsWindow() {
  return settingsWin && !settingsWin.isDestroyed() ? settingsWin : null;
}

module.exports = { openSettingsWindow, getSettingsWindow };
