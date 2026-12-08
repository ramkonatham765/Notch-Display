/**
 * Main NotchBar Renderer Controller:
 * - Hover 150ms expand, click / Alt+V expand, mouseleave / Esc collapse
 * - Transparent area click-through (setIgnoreMouseEvents)
 * - Compact Display toggle ('eye-only' vs 'battery-time')
 * - Priority Task Animation Queue (alarm, notification, water, calendar, charging, lowBattery, timer)
 * - 18-Tool Bottom Dock
 */
'use strict';

(() => {
  const TOOL_META = [
    { id: 'home', name: 'Home', icon: '🏠' },
    { id: 'clipboard', name: 'Clipboard', icon: '📋' },
    { id: 'notes', name: 'Notes', icon: '📝' },
    { id: 'links', name: 'Links', icon: '🔗' },
    { id: 'weather', name: 'Weather', icon: '☁' },
    { id: 'units', name: 'Units', icon: '📐' },
    { id: 'drop', name: 'Drop', icon: '📱' },
    { id: 'shelf', name: 'File Shelf', icon: '📁' },
    { id: 'converter', name: 'Converter', icon: '🖼' },
    { id: 'timers', name: 'Timers', icon: '⏱' },
    { id: 'calendar', name: 'Calendar', icon: '📅' },
    { id: 'clock', name: 'Clock', icon: '🕒' },
    { id: 'screentime', name: 'Screen Time', icon: '📊' },
    { id: 'system', name: 'System', icon: '🖥' },
    { id: 'message', name: 'Message', icon: '💬' },
    { id: 'aicoding', name: 'AI Coding', icon: '⌨' },
    { id: 'analytics', name: 'Analytics', icon: '📈' },
    { id: 'revenue', name: 'Revenue', icon: '💵' },
  ];

  const PRIORITY = {
    alarm: 100,
    timerFinish: 90,
    notification: 85,
    water: 80,
    calendar: 75,
    lowBattery: 70,
    charging: 60,
    fullBattery: 55,
    banner: 15,
  };

  const shell = document.getElementById('notchShell');
  const compactView = document.getElementById('compactView');
  const compactLeft = document.getElementById('compactLeft');
  const compactRight = document.getElementById('compactRight');
  const taskOverlay = document.getElementById('taskOverlay');
  const expandedView = document.getElementById('expandedView');
  const toolViewport = document.getElementById('toolViewport');
  const toolDock = document.getElementById('toolDock');
  const activeToolTitle = document.getElementById('activeToolTitle');
  const headerDate = document.getElementById('headerDate');
  const headerBattery = document.getElementById('headerBattery');
  const actionBanner = document.getElementById('actionBanner');
  const btnModeEye = document.getElementById('btnModeEye');
  const btnModeBat = document.getElementById('btnModeBat');
  const btnPin = document.getElementById('btnPin');
  const btnSettings = document.getElementById('btnSettings');
  const btnCollapse = document.getElementById('btnCollapse');

  const eye = new window.EyeNotchEngine(
    document.getElementById('eyeCanvas'),
    document.getElementById('miniEyeCanvas')
  );
  eye.start();

  const state = {
    expanded: false,
    pinned: false,
    settings: {
      compactDisplay: 'eye-only',
      enabledTools: TOOL_META.map((t) => t.id),
      activeTool: 'home',
      accentColor: '#38BDF8',
      animationIntensity: 'full',
    },
    battery: { hasBattery: true, percent: 100, charging: true },
    timer: { running: false, phase: 'focus', remainingSeconds: 1500, focusMinutes: 25, showInNotch: true },
    banner: { text: '', color: 'aurora', motion: 'marquee', pinned: false },
    eventQueue: [],
    hoverTimer: null,
    mouseIgnored: true,
    collapse() {
      state.pinned = false;
      setExpanded(false);
    },
    selectTool(id) {
      state.settings.activeTool = id;
      window.notchAPI.updateSettings({ activeTool: id });
      renderDock();
      renderActiveTool();
    },
  };

  function setExpanded(next) {
    state.expanded = Boolean(next);
    shell.classList.toggle('expanded', state.expanded);
    shell.classList.toggle('collapsed', !state.expanded);
    compactView.classList.toggle('hidden', state.expanded);
    expandedView.classList.toggle('hidden', !state.expanded);
    window.notchAPI.setExpandedState(state.expanded);
    if (state.expanded) {
      renderHeader();
      renderDock();
      renderActiveTool();
    } else {
      btnPin.classList.remove('active');
    }
  }

  // Click-through forwarding outside the pure-black notch box
  document.addEventListener('mousemove', (e) => {
    const rect = shell.getBoundingClientRect();
    const inside =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;
    if (inside && state.mouseIgnored) {
      state.mouseIgnored = false;
      window.notchAPI.setMouseIgnore(false);
    } else if (!inside && !state.mouseIgnored) {
      state.mouseIgnored = true;
      window.notchAPI.setMouseIgnore(true);
    }
  });

  shell.addEventListener('mouseenter', () => {
    if (state.expanded) return;
    clearTimeout(state.hoverTimer);
    state.hoverTimer = setTimeout(() => setExpanded(true), 150);
  });

  shell.addEventListener('mouseleave', () => {
    clearTimeout(state.hoverTimer);
    if (!state.pinned && state.expanded) {
      setExpanded(false);
    }
  });

  shell.addEventListener('mousedown', (e) => {
    window.notchAPI.focusWindow();
    if (!state.expanded && e.target.closest('#eyeCanvas')) {
      eye.triggerSquish();
    }
  });

  shell.addEventListener('click', (e) => {
    if (!state.expanded && !e.target.closest('button')) {
      state.pinned = true;
      btnPin.classList.add('active');
      setExpanded(true);
    }
  });

  // Drag files directly onto compact or expanded notch to park in File Shelf!
  shell.addEventListener('dragover', (e) => e.preventDefault());
  shell.addEventListener('drop', (e) => {
    e.preventDefault();
    state.shelves = state.shelves || { Work: [], Exports: [] };
    state.activeShelf = state.activeShelf || 'Work';
    let added = 0;
    for (const f of e.dataTransfer.files) {
      const p = window.notchAPI.getFilePath(f);
      if (p) {
        state.shelves[state.activeShelf].push(p);
        added += 1;
      }
    }
    if (added > 0) {
      state.pinned = true;
      setExpanded(true);
      state.selectTool('shelf');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.expanded) {
      state.pinned = false;
      setExpanded(false);
    }
  });

  btnModeEye.onclick = () => window.notchAPI.updateSettings({ compactDisplay: 'eye-only' });
  btnModeBat.onclick = () => window.notchAPI.updateSettings({ compactDisplay: 'battery-time' });
  btnPin.onclick = () => {
    state.pinned = !state.pinned;
    btnPin.classList.toggle('active', state.pinned);
  };
  btnSettings.onclick = () => window.notchAPI.openSettings();
  btnCollapse.onclick = () => state.collapse();

  function enqueueEvent(ev) {
    const item = {
      id: `${ev.kind}-${Date.now()}`,
      kind: ev.kind,
      priority: PRIORITY[ev.kind] ?? 50,
      expiresAt: Date.now() + (ev.durationMs || 5000),
      payload: ev.payload || {},
    };
    state.eventQueue = state.eventQueue.filter((q) => q.kind !== item.kind);
    state.eventQueue.push(item);
    state.eventQueue.sort((a, b) => b.priority - a.priority);
    if (item.kind === 'alarm') eye.playAlarmSound();
    renderCompactState();
  }

  function dismissActiveEvent() {
    const active = state.eventQueue[0];
    if (active && active.kind === 'notification' && active.payload.id) {
      window.notchAPI.dismissOsNotification(active.payload.id);
    }
    state.eventQueue.shift();
    renderCompactState();
  }

  function renderCompactState() {
    const nowMs = Date.now();
    state.eventQueue = state.eventQueue.filter((q) => q.expiresAt > nowMs);
    const active = state.eventQueue[0] || null;
    const mode = state.settings.compactDisplay || 'eye-only';
    const isEyeMode = mode === 'eye-only';

    // Derive eye emotion + timer progress
    let emotion = 'idle';
    if (active) {
      if (active.kind === 'alarm') emotion = 'alert';
      else if (active.kind === 'water') emotion = 'drinking';
      else if (active.kind === 'notification' || active.kind === 'calendar') emotion = 'surprised';
      else if (active.kind === 'charging') emotion = 'love';
      else if (active.kind === 'lowBattery') emotion = 'angry';
      else if (active.kind === 'fullBattery' || active.kind === 'timerFinish') emotion = 'celebrating';
    } else if (state.battery.hasBattery && !state.battery.charging && state.battery.percent < 15) {
      emotion = 'angry';
    } else if (state.timer.running) {
      emotion = state.timer.phase === 'break' ? 'happy' : 'focused';
    } else if (eye.idleMs >= 120000) {
      emotion = 'sleepy';
    }

    const totalSec = (state.timer.focusMinutes || 25) * 60;
    const progress =
      state.timer.running && totalSec > 0
        ? Math.max(0, Math.min(1, 1 - state.timer.remainingSeconds / totalSec))
        : null;
    eye.setEmotion(emotion, progress);

    // Compact notch wings + task overlay
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    const batPct = state.battery.percent ?? 100;
    const lowBat = state.battery.hasBattery && !state.battery.charging && batPct < 15;

    document.getElementById('eyeCanvas').classList.toggle('hidden', !isEyeMode && !active);
    shell.classList.toggle('wide-event', Boolean(active));

    if (isEyeMode) {
      compactLeft.innerHTML =
        !active && state.timer.running && state.timer.showInNotch
          ? `<span style="color:#38bdf8">${Math.ceil(state.timer.remainingSeconds / 60)}m</span>`
          : '';
      compactRight.innerHTML =
        !active && state.banner.pinned && state.banner.text
          ? `<span class="${state.banner.motion === 'marquee' ? 'marquee-text' : ''}" style="max-width:75px;overflow:hidden;color:#7dd3fc">${state.banner.text}</span>`
          : '';
    } else {
      compactLeft.innerHTML = `<span>${timeStr}</span>${
        state.timer.running ? `<span style="color:#38bdf8">· ${Math.ceil(state.timer.remainingSeconds / 60)}m</span>` : ''
      }`;
      compactRight.innerHTML = state.battery.hasBattery
        ? `<span class="${lowBat ? 'low-bat-blink' : ''}">${state.battery.charging ? '⚡ ' : ''}${batPct}%</span>`
        : '<span>AC</span>';
    }

    // Active task overlay (Water / Alarm / Notification / Calendar)
    if (active) {
      taskOverlay.classList.remove('hidden');
      if (active.kind === 'water') {
        taskOverlay.innerHTML = `
          <span class="task-title" style="color:#7dd3fc">💧 Drink water</span>
          <button id="ovDrank" class="task-btn">I drank</button>
          <button id="ovClose" class="task-btn secondary">✕</button>
        `;
        taskOverlay.querySelector('#ovDrank').onclick = async (e) => {
          e.stopPropagation();
          await window.notchAPI.logWaterDrank();
          eye.flashHydrated();
          dismissActiveEvent();
        };
      } else if (active.kind === 'alarm') {
        taskOverlay.innerHTML = `
          <span class="task-title" style="color:#fde047">⏰ ${active.payload.title || 'Alarm'}</span>
          <button id="ovSnooze" class="task-btn secondary">5m</button>
          <button id="ovClose" class="task-btn">Dismiss</button>
        `;
        taskOverlay.querySelector('#ovSnooze').onclick = async (e) => {
          e.stopPropagation();
          await window.notchAPI.snoozeAlarm(5);
          dismissActiveEvent();
        };
      } else if (active.kind === 'calendar') {
        taskOverlay.innerHTML = `
          <span class="task-title">📅 ${active.payload.title} (in ${active.payload.minutesLeft}m)</span>
          <button id="ovClose" class="task-btn secondary">✕</button>
        `;
      } else if (active.kind === 'notification') {
        taskOverlay.innerHTML = `
          <span class="task-title">${active.payload.appName}: ${active.payload.title}</span>
          <button id="ovClose" class="task-btn secondary">✕</button>
        `;
      } else {
        taskOverlay.innerHTML = `<button id="ovClose" class="task-btn secondary">✕</button>`;
      }
      const closeBtn = taskOverlay.querySelector('#ovClose');
      if (closeBtn) {
        closeBtn.onclick = (e) => {
          e.stopPropagation();
          dismissActiveEvent();
        };
      }
      actionBanner.classList.remove('hidden');
      actionBanner.innerHTML = `<span>${active.payload.title || active.kind} — ${active.payload.body || ''}</span><button id="expDismiss" class="btn-ghost">Dismiss</button>`;
      actionBanner.querySelector('#expDismiss').onclick = dismissActiveEvent;
    } else {
      taskOverlay.classList.add('hidden');
      actionBanner.classList.add('hidden');
    }
  }

  function renderHeader() {
    const def = TOOL_META.find((t) => t.id === state.settings.activeTool) || TOOL_META[0];
    activeToolTitle.textContent = def.name;
    headerDate.textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
    headerBattery.textContent = state.battery.hasBattery
      ? `${state.battery.percent}% ${state.battery.charging ? '⚡' : ''}`
      : 'AC';
    btnModeEye.classList.toggle('active', state.settings.compactDisplay === 'eye-only');
    btnModeBat.classList.toggle('active', state.settings.compactDisplay === 'battery-time');
  }

  function renderDock() {
    const enabled = new Set(state.settings.enabledTools || TOOL_META.map((t) => t.id));
    toolDock.innerHTML = TOOL_META.filter((t) => enabled.has(t.id))
      .map(
        (t) =>
          `<button class="dock-btn ${t.id === state.settings.activeTool ? 'active' : ''}" data-tool="${t.id}" title="${t.name}">${t.icon}</button>`
      )
      .join('');
    toolDock.querySelectorAll('[data-tool]').forEach((b) => {
      b.onclick = () => state.selectTool(b.dataset.tool);
    });
  }

  function renderActiveTool() {
    const id = state.settings.activeTool || 'home';
    const fn = window.NotchTools[id];
    if (typeof fn === 'function') {
      fn(toolViewport, state);
    }
  }

  // Subscribe to Main Process streams
  window.notchAPI.onCursorPoint((pt) => eye.setGlobalCursor(pt));
  window.notchAPI.onToggleExpand((force) => {
    const next = typeof force === 'boolean' ? force : !state.expanded;
    state.pinned = next;
    setExpanded(next);
  });
  window.notchAPI.onBatteryUpdate((bat) => {
    state.battery = bat;
    renderHeader();
    renderCompactState();
  });
  window.notchAPI.onTimerUpdate((t) => {
    state.timer = t;
    renderCompactState();
    const ro = document.getElementById('timerReadout');
    if (ro) {
      const s = t.mode === 'stopwatch' ? t.elapsedSeconds : t.remainingSeconds;
      ro.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }
  });
  window.notchAPI.onNotchEvent((ev) => enqueueEvent(ev));
  window.notchAPI.onSettingsChanged((next) => {
    state.settings = next;
    document.documentElement.style.setProperty('--accent', next.accentColor || '#38BDF8');
    eye.intensity = next.animationIntensity || 'full';
    renderHeader();
    renderDock();
    renderCompactState();
  });

  // Boot
  Promise.all([
    window.notchAPI.getSettings(),
    window.notchAPI.getBattery(),
    window.notchAPI.getTimerState(),
    window.notchAPI.getMessageBanner(),
  ]).then(([settings, battery, timer, banner]) => {
    state.settings = settings;
    state.battery = battery;
    state.timer = timer;
    state.banner = banner;
    document.documentElement.style.setProperty('--accent', settings.accentColor || '#38BDF8');
    eye.intensity = settings.animationIntensity || 'full';
    renderHeader();
    renderDock();
    renderCompactState();
  });

  setInterval(renderCompactState, 1000);
})();
