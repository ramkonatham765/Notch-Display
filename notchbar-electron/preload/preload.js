/**
 * Secure Preload Bridge (contextIsolation: true, nodeIntegration: false).
 * Exposes curated window.notchAPI methods via contextBridge without leaking raw ipcRenderer.
 */
'use strict';

const { contextBridge, ipcRenderer, webUtils } = require('electron');

function subscribe(channel, callback) {
  if (typeof callback !== 'function') return () => {};
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('notchAPI', {
  // Window & Notch interaction
  setMouseIgnore: (ignore) => ipcRenderer.send('notch:setMouseIgnore', Boolean(ignore)),
  setExpandedState: (expanded) => ipcRenderer.send('notch:expandedState', Boolean(expanded)),
  focusWindow: () => ipcRenderer.send('notch:focusWindow'),
  openSettings: () => ipcRenderer.send('settings:open'),
  openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
  getDisplays: () => ipcRenderer.invoke('system:getDisplays'),
  getFilePath: (file) => {
    try {
      return webUtils && webUtils.getPathForFile ? webUtils.getPathForFile(file) : file.path || '';
    } catch {
      return file.path || '';
    }
  },
  startFileDrag: (filePath) => ipcRenderer.send('shelf:startDrag', filePath),

  // Live subscriptions
  onCursorPoint: (cb) => subscribe('cursor:point', cb),
  onToggleExpand: (cb) => subscribe('notch:toggleExpand', cb),
  onBatteryUpdate: (cb) => subscribe('battery:update', cb),
  onSystemUpdate: (cb) => subscribe('system:update', cb),
  onMediaUpdate: (cb) => subscribe('media:update', cb),
  onClipboardUpdate: (cb) => subscribe('clipboard:update', cb),
  onTimerUpdate: (cb) => subscribe('timer:update', cb),
  onNotchEvent: (cb) => subscribe('notch:event', cb),
  onSettingsChanged: (cb) => subscribe('settings:changed', cb),
  onNotificationStatus: (cb) => subscribe('notifications:status', cb),

  // Settings & Secrets
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (patch) => ipcRenderer.invoke('settings:update', patch),
  setSecret: (name, value) => ipcRenderer.invoke('secrets:set', { name, value }),
  requestNotificationAccess: () => ipcRenderer.invoke('notifications:requestAccess'),
  dismissOsNotification: (id) => ipcRenderer.send('notifications:dismiss', id),

  // Battery & System
  getBattery: () => ipcRenderer.invoke('battery:get'),
  getSystemSnapshot: () => ipcRenderer.invoke('system:get'),
  setVolume: (level) => ipcRenderer.invoke('system:setVolume', level),
  setMuted: (muted) => ipcRenderer.invoke('system:setMuted', muted),

  // Media
  getMedia: () => ipcRenderer.invoke('media:get'),
  mediaControl: (action) => ipcRenderer.invoke('media:control', action),

  // Clipboard
  getClipboard: () => ipcRenderer.invoke('clipboard:get'),
  toggleClipboardPin: (id) => ipcRenderer.invoke('clipboard:togglePin', id),
  deleteClipboard: (id) => ipcRenderer.invoke('clipboard:delete', id),
  pasteClipboardItem: (item) => ipcRenderer.invoke('clipboard:paste', item),

  // Notes, Links, Message, Clocks
  getNotes: () => ipcRenderer.invoke('notes:get'),
  saveNotes: (notes) => ipcRenderer.invoke('notes:save', notes),
  getLinks: () => ipcRenderer.invoke('links:get'),
  saveLinks: (links) => ipcRenderer.invoke('links:save', links),
  getMessageBanner: () => ipcRenderer.invoke('message:get'),
  saveMessageBanner: (banner) => ipcRenderer.invoke('message:save', banner),
  getWorldClocks: () => ipcRenderer.invoke('clocks:get'),
  saveWorldClocks: (clocks) => ipcRenderer.invoke('clocks:save', clocks),

  // Weather & Units
  getWeather: (city) => ipcRenderer.invoke('weather:get', city),
  convertUnit: (payload) => ipcRenderer.invoke('units:convert', payload),
  getRecentUnits: () => ipcRenderer.invoke('units:recent'),

  // Files: Drop, Shelf, Converter
  getDropStatus: () => ipcRenderer.invoke('drop:status'),
  dropAddFile: (filePath) => ipcRenderer.invoke('drop:addFile', filePath),
  dropSetPin: (cfg) => ipcRenderer.invoke('drop:setPin', cfg),
  dropRegenPin: () => ipcRenderer.invoke('drop:regenPin'),
  pickFiles: (options) => ipcRenderer.invoke('dialog:pickFiles', options),
  pickDirectory: () => ipcRenderer.invoke('dialog:pickDir'),
  convertFiles: (opts) => ipcRenderer.invoke('converter:run', opts),

  // Timers, Water, Alarms
  getTimerState: () => ipcRenderer.invoke('timer:get'),
  setTimerState: (state) => ipcRenderer.invoke('timer:set', state),
  getWaterState: () => ipcRenderer.invoke('water:get'),
  logWaterDrank: () => ipcRenderer.invoke('water:drink'),
  getAlarms: () => ipcRenderer.invoke('alarms:get'),
  saveAlarms: (alarms) => ipcRenderer.invoke('alarms:save', alarms),
  snoozeAlarm: (minutes) => ipcRenderer.invoke('alarms:snooze', minutes),
  triggerTestEvent: (kind) => ipcRenderer.invoke('notch:testEvent', kind),

  // Calendar & Screen Time
  getCalendar: () => ipcRenderer.invoke('calendar:get'),
  saveCalendarEvent: (ev) => ipcRenderer.invoke('calendar:save', ev),
  deleteCalendarEvent: (id) => ipcRenderer.invoke('calendar:delete', id),
  subscribeCalendarIcs: (url) => ipcRenderer.invoke('calendar:subscribe', url),
  getScreenTime: () => ipcRenderer.invoke('screentime:get'),

  // Specialist
  getAiCoding: () => ipcRenderer.invoke('specialist:aiCoding'),
  getAnalytics: (site) => ipcRenderer.invoke('specialist:analytics', site),
  getRevenue: () => ipcRenderer.invoke('specialist:revenue'),
});
