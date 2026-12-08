/**
 * NotchBar Main Process (Electron)
 * - Single-instance lock
 * - Frameless, transparent, alwaysOnTop('screen-saver'), skipTaskbar, non-focus-stealing notch window
 * - Multi-monitor & DPI repositioning
 * - 60Hz global cursor tracking for Eye Notch gaze
 * - Fullscreen app/game auto-hide
 * - Global hotkey (Alt+V configurable), System Tray, Windows Startup
 * - Real PC services & IPC orchestration
 */
'use strict';

const fs = require('fs');
const path = require('path');
const {
  app,
  BrowserWindow,
  dialog,
  globalShortcut,
  ipcMain,
  powerMonitor,
  screen,
  shell,
} = require('electron');

const { StorageService } = require('../services/storage');
const { BatteryService } = require('../services/batteryService');
const { SystemService } = require('../services/systemService');
const { ScreenTimeService } = require('../services/screenTimeService');
const { ClipboardService } = require('../services/clipboardService');
const { WindowsBridge } = require('../services/windowsBridge');
const { DropServer } = require('../services/dropServer');
const { convertFileBatch } = require('../services/converterService');
const { CalendarService } = require('../services/calendarService');
const { WeatherUnitsService } = require('../services/weatherUnitsService');
const { SpecialistService } = require('../services/specialistService');
const { SchedulerService } = require('../services/scheduler');
const { TrayManager } = require('./tray');
const { openSettingsWindow, getSettingsWindow } = require('./settingsWindow');

const NOTCH_WIN_WIDTH = 780;
const NOTCH_WIN_HEIGHT = 480;

let mainWindow = null;
let storage = null;
let batteryService = null;
let systemService = null;
let screenTimeService = null;
let clipboardService = null;
let windowsBridge = null;
let dropServer = null;
let calendarService = null;
let weatherUnitsService = null;
let specialistService = null;
let scheduler = null;
let trayManager = null;

let cursorPollTimer = null;
let registeredHotkey = '';
let isUserHidden = false;
let isFullscreenHidden = false;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

app.on('second-instance', () => {
  if (mainWindow) {
    isUserHidden = false;
    positionNotchWindow();
    mainWindow.showInactive();
    mainWindow.webContents.send('notch:toggleExpand', true);
  }
});

function getTargetDisplay() {
  const displays = screen.getAllDisplays();
  const idx = storage ? Number(storage.store.get('monitorIndex') || 0) : 0;
  return displays[idx] || screen.getPrimaryDisplay();
}

function positionNotchWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const display = getTargetDisplay();
  const { x, y, width } = display.bounds;
  const winX = Math.round(x + (width - NOTCH_WIN_WIDTH) / 2);
  const winY = Math.round(y);
  mainWindow.setBounds({
    x: winX,
    y: winY,
    width: NOTCH_WIN_WIDTH,
    height: NOTCH_WIN_HEIGHT,
  });
}

function applyWindowVisibility() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (isUserHidden || isFullscreenHidden) {
    mainWindow.hide();
  } else {
    positionNotchWindow();
    mainWindow.showInactive();
  }
  if (trayManager) trayManager.refreshMenu(!isUserHidden);
}

function registerConfiguredHotkey(shortcut) {
  try {
    if (registeredHotkey) {
      globalShortcut.unregister(registeredHotkey);
      registeredHotkey = '';
    }
    const combo = String(shortcut || 'Alt+V').trim();
    if (!combo) return false;
    const ok = globalShortcut.register(combo, () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (isUserHidden) {
        isUserHidden = false;
        applyWindowVisibility();
      }
      mainWindow.webContents.send('notch:toggleExpand');
    });
    if (ok) registeredHotkey = combo;
    return ok;
  } catch {
    return false;
  }
}

function applyLoginSetting(enabled) {
  try {
    app.setLoginItemSettings({
      openAtLogin: Boolean(enabled),
      path: process.execPath,
    });
  } catch {
    // Ignore on non-packaged dev environments
  }
}

function createNotchWindow() {
  mainWindow = new BrowserWindow({
    width: NOTCH_WIN_WIDTH,
    height: NOTCH_WIN_HEIGHT,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    hasShadow: false,
    show: false,
    focusable: true,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.setAlwaysOnTop(true, 'screen-saver', 1);
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
  mainWindow.setIgnoreMouseEvents(true, { forward: true });

  positionNotchWindow();
  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    applyWindowVisibility();
  });

  mainWindow.on('blur', () => {
    // Release focus cleanly when clicking back into another Windows app
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('notch:toggleExpand', false);
    }
  });
}

function startCursorTracking() {
  if (cursorPollTimer) clearInterval(cursorPollTimer);
  let lastX = -1;
  let lastY = -1;

  cursorPollTimer = setInterval(() => {
    if (!mainWindow || mainWindow.isDestroyed() || !mainWindow.isVisible()) return;
    try {
      const pt = screen.getCursorScreenPoint();
      const bounds = mainWindow.getBounds();
      const anchorX = bounds.x + bounds.width / 2;
      const anchorY = bounds.y + 18;
      const idleSec = powerMonitor ? powerMonitor.getSystemIdleTime() : 0;

      if (pt.x !== lastX || pt.y !== lastY || idleSec >= 119) {
        lastX = pt.x;
        lastY = pt.y;
        mainWindow.webContents.send('cursor:point', {
          x: pt.x,
          y: pt.y,
          anchorX,
          anchorY,
          idleMs: idleSec * 1000,
        });
      }
    } catch {
      // Ignore transient display disconnect
    }
  }, 16); // ~60Hz
}

function broadcast(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
  const sWin = getSettingsWindow();
  if (sWin) {
    sWin.webContents.send(channel, payload);
  }
}

function initServices() {
  storage = new StorageService();
  windowsBridge = new WindowsBridge();
  batteryService = new BatteryService();
  systemService = new SystemService();
  screenTimeService = new ScreenTimeService(storage);
  clipboardService = new ClipboardService(storage, windowsBridge, () => screenTimeService.currentApp);
  dropServer = new DropServer();
  calendarService = new CalendarService(storage);
  weatherUnitsService = new WeatherUnitsService(storage);
  specialistService = new SpecialistService(storage);
  scheduler = new SchedulerService(storage);

  batteryService.on('update', (state) => broadcast('battery:update', state));
  batteryService.on('event', (ev) => {
    broadcast('notch:event', {
      kind: ev.kind,
      durationMs: ev.kind === 'lowBattery' ? 8000 : 4500,
      payload: ev.state,
    });
  });

  systemService.on('update', (snap) => broadcast('system:update', snap));
  clipboardService.on('change', (items) => broadcast('clipboard:update', items));
  scheduler.on('timerUpdate', (t) => broadcast('timer:update', t));
  scheduler.on('notchEvent', (ev) => broadcast('notch:event', ev));

  screenTimeService.on('limitReached', (info) => {
    broadcast('notch:event', {
      kind: 'notification',
      durationMs: 6500,
      payload: {
        appName: 'Screen Time',
        title: 'Daily limit reached',
        body: `${info.totalMinutes} min today (limit ${info.limitMin} min)`,
      },
    });
  });

  windowsBridge.on('notificationStatus', (st) => broadcast('notifications:status', st));
  windowsBridge.on('media', (media) => broadcast('media:update', media));
  windowsBridge.on('notification', (notif) => {
    const settings = storage.getSettings();
    const list = (settings.notificationFilterList || []).map((s) => s.toLowerCase());
    const appLower = String(notif.appName || '').toLowerCase();
    if (settings.notificationAllowDenyMode === 'allow' && list.length > 0) {
      if (!list.some((item) => appLower.includes(item))) return;
    } else if (settings.notificationAllowDenyMode === 'deny' && list.length > 0) {
      if (list.some((item) => appLower.includes(item))) return;
    }
    broadcast('notch:event', {
      kind: 'notification',
      durationMs: 5000,
      payload: notif,
    });
  });

  windowsBridge.on('fullscreen', (active) => {
    const hideOnFs = storage.store.get('hideOnFullscreen');
    isFullscreenHidden = Boolean(hideOnFs && active);
    applyWindowVisibility();
  });

  dropServer.on('fileReceived', (entry) => {
    broadcast('notch:event', {
      kind: 'notification',
      durationMs: 5000,
      payload: {
        appName: 'NotchBar Drop',
        title: 'File received over Wi-Fi',
        body: entry.name,
      },
    });
  });

  windowsBridge.start();
  batteryService.start();
  systemService.start();
  screenTimeService.start();
  clipboardService.start();
  scheduler.start();
  dropServer.start().catch(() => {});
  calendarService.refreshSubscriptions().catch(() => {});
}

function registerIpc() {
  ipcMain.on('notch:setMouseIgnore', (_e, ignore) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.setIgnoreMouseEvents(Boolean(ignore), { forward: true });
  });

  ipcMain.on('notch:expandedState', () => {});

  ipcMain.on('notch:focusWindow', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.focus();
    }
  });

  ipcMain.on('settings:open', () => openSettingsWindow());

  ipcMain.handle('shell:openExternal', async (_e, url) => {
    if (/^https?:\/\//i.test(String(url || ''))) {
      await shell.openExternal(url);
      return true;
    }
    return false;
  });

  ipcMain.handle('system:getDisplays', () =>
    screen.getAllDisplays().map((d, idx) => ({
      index: idx,
      label: d.label || `Display ${idx + 1} (${d.size.width}×${d.size.height})`,
      primary: d.id === screen.getPrimaryDisplay().id,
    }))
  );

  ipcMain.on('shelf:startDrag', (event, filePath) => {
    if (!filePath || !fs.existsSync(filePath)) return;
    const iconPath = path.join(__dirname, '..', 'assets', 'tray-icon.png');
    event.sender.startDrag({
      file: filePath,
      icon: iconPath,
    });
  });

  // Settings & Secrets
  ipcMain.handle('settings:get', () => storage.getSettings());
  ipcMain.handle('settings:update', (_e, patch) => {
    const prevHotkey = storage.store.get('hotkey');
    const prevStartup = storage.store.get('startWithWindows');
    const prevMonitor = storage.store.get('monitorIndex');
    const next = storage.updateSettings(patch);
    if (patch.hotkey && patch.hotkey !== prevHotkey) {
      registerConfiguredHotkey(patch.hotkey);
    }
    if (typeof patch.startWithWindows === 'boolean' && patch.startWithWindows !== prevStartup) {
      applyLoginSetting(patch.startWithWindows);
    }
    if (typeof patch.monitorIndex === 'number' && patch.monitorIndex !== prevMonitor) {
      positionNotchWindow();
    }
    if (typeof patch.hideOnFullscreen === 'boolean' && !patch.hideOnFullscreen) {
      isFullscreenHidden = false;
      applyWindowVisibility();
    }
    if (trayManager) trayManager.refreshMenu(!isUserHidden);
    broadcast('settings:changed', next);
    return next;
  });

  ipcMain.handle('secrets:set', (_e, { name, value }) => {
    storage.setSecret(name, value);
    const next = storage.getSettings();
    broadcast('settings:changed', next);
    return next;
  });

  ipcMain.handle('notifications:requestAccess', () => {
    windowsBridge.requestNotificationAccess();
    if (process.platform === 'win32') {
      shell.openExternal('ms-settings:privacy-notifications');
    }
    return windowsBridge.notificationStatus;
  });

  ipcMain.on('notifications:dismiss', (_e, id) => {
    windowsBridge.dismissNotification(id);
  });

  // Battery & System
  ipcMain.handle('battery:get', () => batteryService.getState());
  ipcMain.handle('system:get', () => systemService.getSnapshot());
  ipcMain.handle('system:setVolume', (_e, level) => systemService.setVolume(level));
  ipcMain.handle('system:setMuted', (_e, muted) => systemService.setMuted(muted));

  // Media
  ipcMain.handle('media:get', () => windowsBridge.media);
  ipcMain.handle('media:control', (_e, action) => windowsBridge.mediaControl(action));

  // Clipboard
  ipcMain.handle('clipboard:get', () => storage.getClipboardItems());
  ipcMain.handle('clipboard:togglePin', (_e, id) => {
    const items = storage.toggleClipboardPin(id);
    broadcast('clipboard:update', items);
    return items;
  });
  ipcMain.handle('clipboard:delete', (_e, id) => {
    const items = storage.deleteClipboardItem(id);
    broadcast('clipboard:update', items);
    return items;
  });
  ipcMain.handle('clipboard:paste', (_e, item) => clipboardService.copyAndPaste(item));

  // Notes, Links, Message, Clocks
  ipcMain.handle('notes:get', () => storage.store.get('notes'));
  ipcMain.handle('notes:save', (_e, notes) => {
    storage.store.set('notes', notes);
    return notes;
  });
  ipcMain.handle('links:get', () => storage.store.get('links'));
  ipcMain.handle('links:save', (_e, links) => {
    storage.store.set('links', links);
    return links;
  });
  ipcMain.handle('message:get', () => storage.store.get('messageBanner'));
  ipcMain.handle('message:save', (_e, banner) => {
    storage.store.set('messageBanner', banner);
    broadcast('notch:event', {
      kind: 'banner',
      durationMs: 4000,
      payload: banner,
    });
    return banner;
  });
  ipcMain.handle('clocks:get', () => storage.store.get('worldClocks'));
  ipcMain.handle('clocks:save', (_e, clocks) => {
    storage.store.set('worldClocks', clocks);
    return clocks;
  });

  // Weather & Units
  ipcMain.handle('weather:get', (_e, city) => weatherUnitsService.getWeather(city));
  ipcMain.handle('units:convert', (_e, payload) => weatherUnitsService.convert(payload));
  ipcMain.handle('units:recent', () => storage.getRecentUnits());

  // Drop, Shelf, Converter
  ipcMain.handle('drop:status', () => dropServer.getStatus());
  ipcMain.handle('drop:addFile', (_e, filePath) => {
    dropServer.addSharedFile(filePath);
    return dropServer.getStatus();
  });
  ipcMain.handle('drop:setPin', (_e, cfg) => dropServer.setPinConfig(cfg));
  ipcMain.handle('drop:regenPin', () => dropServer.regeneratePin());

  ipcMain.handle('dialog:pickFiles', async (_e, opts) => {
    const res = await dialog.showOpenDialog({
      properties: ['openFile', 'multiSelections'],
      filters: opts?.filters || [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }],
    });
    return res.canceled ? [] : res.filePaths;
  });

  ipcMain.handle('dialog:pickDir', async () => {
    const res = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] });
    return res.canceled ? '' : res.filePaths[0];
  });

  ipcMain.handle('converter:run', (_e, opts) => convertFileBatch(opts));

  // Timers, Water, Alarms
  ipcMain.handle('timer:get', () => storage.store.get('timerState'));
  ipcMain.handle('timer:set', (_e, state) => {
    storage.store.set('timerState', state);
    broadcast('timer:update', state);
    return state;
  });
  ipcMain.handle('water:get', () => ({
    glassesToday: storage.getWaterCountToday(),
    settings: storage.store.get('waterSettings'),
  }));
  ipcMain.handle('water:drink', () => {
    const glassesToday = storage.incrementWaterToday();
    return { glassesToday, settings: storage.store.get('waterSettings') };
  });
  ipcMain.handle('alarms:get', () => storage.store.get('alarms'));
  ipcMain.handle('alarms:save', (_e, alarms) => {
    storage.store.set('alarms', alarms);
    return alarms;
  });
  ipcMain.handle('alarms:snooze', (_e, min) => scheduler.snoozeAlarm(min || 5));
  ipcMain.handle('notch:testEvent', (_e, kind) => {
    scheduler.triggerTestEvent(kind);
    return true;
  });

  // Calendar & Screen Time
  ipcMain.handle('calendar:get', () => calendarService.getAllData());
  ipcMain.handle('calendar:save', (_e, ev) => calendarService.saveEvent(ev));
  ipcMain.handle('calendar:delete', (_e, id) => calendarService.deleteEvent(id));
  ipcMain.handle('calendar:subscribe', (_e, url) => calendarService.subscribeIcs(url));
  ipcMain.handle('screentime:get', () => screenTimeService.getScreenTimeSummary(7));

  // Specialist
  ipcMain.handle('specialist:aiCoding', () => specialistService.getAiCodingStats());
  ipcMain.handle('specialist:analytics', (_e, site) => specialistService.getAnalytics(site));
  ipcMain.handle('specialist:revenue', () => specialistService.getRevenue());
}

app.whenReady().then(() => {
  initServices();
  registerIpc();
  createNotchWindow();
  startCursorTracking();

  const settings = storage.getSettings();
  registerConfiguredHotkey(settings.hotkey);
  applyLoginSetting(settings.startWithWindows);

  trayManager = new TrayManager({
    storage,
    onToggleVisibility: () => {
      isUserHidden = !isUserHidden;
      applyWindowVisibility();
    },
    onOpenSettings: () => openSettingsWindow(),
    onSetCompactDisplay: (mode) => {
      const next = storage.updateSettings({ compactDisplay: mode });
      broadcast('settings:changed', next);
      trayManager.refreshMenu(!isUserHidden);
    },
    onSetStartup: (enabled) => {
      applyLoginSetting(enabled);
      const next = storage.updateSettings({ startWithWindows: enabled });
      broadcast('settings:changed', next);
      trayManager.refreshMenu(!isUserHidden);
    },
    onQuit: () => {
      app.quit();
    },
  });
  trayManager.init();

  screen.on('display-metrics-changed', positionNotchWindow);
  screen.on('display-added', positionNotchWindow);
  screen.on('display-removed', positionNotchWindow);
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  if (cursorPollTimer) clearInterval(cursorPollTimer);
  if (batteryService) batteryService.stop();
  if (systemService) systemService.stop();
  if (screenTimeService) screenTimeService.stop();
  if (clipboardService) clipboardService.stop();
  if (scheduler) scheduler.stop();
  if (windowsBridge) windowsBridge.stop();
  if (dropServer) dropServer.stop();
  if (trayManager) trayManager.destroy();
});

app.on('window-all-closed', () => {
  // Keep running in Windows System Tray unless explicitly Quit
});
