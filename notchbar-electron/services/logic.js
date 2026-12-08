/**
 * Pure deterministic domain logic for NotchBar:
 * - Animation priority queue & emotion state machine
 * - Clipboard password-manager format filtering
 * - Timer / Pomodoro state machine
 * - 8-category unit conversions
 * - RFC 5545 (.ics) light parser
 */
'use strict';

const ALL_TOOL_IDS = [
  'home',
  'clipboard',
  'notes',
  'links',
  'weather',
  'units',
  'drop',
  'shelf',
  'converter',
  'timers',
  'calendar',
  'clock',
  'screentime',
  'system',
  'message',
  'aicoding',
  'analytics',
  'revenue',
];

const ANIMATION_PRIORITY = {
  alarm: 100,
  notification: 85,
  water: 80,
  calendar: 75,
  lowBattery: 70,
  charging: 60,
  fullBattery: 55,
  timerFinish: 90,
  timerBreak: 40,
  timerFocus: 30,
  banner: 15,
};

/**
 * Enqueue a notch task animation while respecting priority ordering
 * so overlapping Windows events never glitch or overwrite critical alarms.
 * @param {Array<object>} queue
 * @param {object} event
 * @returns {Array<object>}
 */
function enqueueNotchAnimation(queue, event) {
  const priority =
    typeof event.priority === 'number'
      ? event.priority
      : ANIMATION_PRIORITY[event.kind] ?? 50;
  const item = {
    id: event.id || `${event.kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind: event.kind,
    priority,
    createdAt: event.createdAt || Date.now(),
    durationMs: event.durationMs ?? 5000,
    payload: event.payload || {},
  };
  const filtered = queue.filter((q) => q.id !== item.id);
  filtered.push(item);
  filtered.sort((a, b) => b.priority - a.priority || a.createdAt - b.createdAt);
  return filtered;
}

/**
 * Derive current Eye Notch emotion from active animation, battery, idle time, and timer state.
 * @param {object} ctx
 * @returns {'idle'|'happy'|'sleepy'|'surprised'|'alert'|'drinking'|'sad'|'focused'|'celebrating'|'love'|'angry'}
 */
function resolveEyeEmotion(ctx) {
  const active = ctx.activeAnimation;
  if (active) {
    switch (active.kind) {
      case 'alarm':
        return 'alert';
      case 'water':
        return 'drinking';
      case 'notification':
        return 'surprised';
      case 'calendar':
        return 'curious' in {} ? 'idle' : 'surprised';
      case 'charging':
        return 'love';
      case 'fullBattery':
      case 'timerFinish':
        return 'celebrating';
      case 'lowBattery':
        return 'angry';
      case 'timerBreak':
        return 'happy';
      case 'timerFocus':
        return 'focused';
      default:
        break;
    }
  }
  if (ctx.hasBattery && !ctx.charging && ctx.batteryLevel < 15) return 'angry';
  if (ctx.timerRunning && ctx.timerPhase === 'focus') return 'focused';
  if (ctx.timerRunning && ctx.timerPhase === 'break') return 'happy';
  if (ctx.idleMs >= 120000) return 'sleepy';
  return 'idle';
}

/**
 * Detect Windows clipboard formats inserted by password managers (KeePass, 1Password, Bitwarden).
 * @param {string[]} formats
 * @returns {boolean}
 */
function isProtectedClipboardFormat(formats) {
  if (!Array.isArray(formats)) return false;
  const blocked = [
    'ExcludeClipboardContentFromMonitorProcessing',
    'CanIncludeInClipboardHistory',
    'Clipboard Viewer Ignore',
    'org.nspasteboard.ConcealedType',
  ];
  return formats.some((fmt) =>
    blocked.some((b) => String(fmt).toLowerCase().includes(b.toLowerCase()))
  );
}

/**
 * Advance a running timer state by 1 second cleanly.
 * @param {object} timer
 * @returns {{ timer: object, event: null | 'focus_complete' | 'break_complete' | 'countdown_complete' }}
 */
function tickTimerState(timer) {
  if (!timer || !timer.running) return { timer, event: null };
  if (timer.mode === 'stopwatch') {
    return {
      timer: { ...timer, elapsedSeconds: (timer.elapsedSeconds || 0) + 1 },
      event: null,
    };
  }
  const nextRem = Math.max(0, (timer.remainingSeconds || 0) - 1);
  if (nextRem > 0) {
    return {
      timer: { ...timer, remainingSeconds: nextRem },
      event: null,
    };
  }
  if (timer.mode === 'pomodoro') {
    if (timer.phase === 'focus') {
      const breakSec = (timer.breakMinutes || 5) * 60;
      return {
        timer: {
          ...timer,
          phase: 'break',
          remainingSeconds: breakSec,
          running: true,
        },
        event: 'focus_complete',
      };
    }
    const nextSession =
      (timer.sessionIndex || 1) >= (timer.totalSessions || 4)
        ? 1
        : (timer.sessionIndex || 1) + 1;
    const focusSec = (timer.focusMinutes || 25) * 60;
    return {
      timer: {
        ...timer,
        phase: 'focus',
        sessionIndex: nextSession,
        remainingSeconds: focusSec,
        running: false,
      },
      event: 'break_complete',
    };
  }
  return {
    timer: { ...timer, remainingSeconds: 0, running: false },
    event: 'countdown_complete',
  };
}

const DEFAULT_CURRENCY_RATES = {
  USD: 1,
  INR: 84.6,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 151.4,
  AUD: 1.53,
  CAD: 1.4,
  SGD: 1.34,
};

const UNIT_FACTORS = {
  length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
  weight: { kg: 1, g: 0.001, mg: 0.000001, lb: 0.45359237, oz: 0.028349523125 },
  data: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 },
  volume: { L: 1, mL: 0.001, gal: 3.785411784, qt: 0.946352946, cup: 0.2365882365 },
  speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, knot: 0.514444 },
  time: { s: 1, ms: 0.001, min: 60, h: 3600, d: 86400 },
};

/**
 * Convert values across length, weight, temperature, data, volume, speed, time, and currency.
 */
function convertUnit(category, value, fromUnit, toUnit, currencyRates = DEFAULT_CURRENCY_RATES) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  if (fromUnit === toUnit) return num;

  if (category === 'temperature') {
    let c = num;
    if (fromUnit === 'F') c = ((num - 32) * 5) / 9;
    else if (fromUnit === 'K') c = num - 273.15;
    if (toUnit === 'C') return c;
    if (toUnit === 'F') return (c * 9) / 5 + 32;
    if (toUnit === 'K') return c + 273.15;
    return c;
  }

  if (category === 'currency') {
    const rates = currencyRates || DEFAULT_CURRENCY_RATES;
    const fromRate = rates[fromUnit] || 1;
    const toRate = rates[toUnit] || 1;
    const usd = num / fromRate;
    return usd * toRate;
  }

  const table = UNIT_FACTORS[category];
  if (!table || !table[fromUnit] || !table[toUnit]) return num;
  return (num * table[fromUnit]) / table[toUnit];
}

/**
 * Lightweight RFC 5545 (.ics) fallback parser for calendar subscriptions.
 * @param {string} icsText
 * @returns {Array<{id: string, title: string, date: string, time: string}>}
 */
function parseSimpleIcs(icsText) {
  if (!icsText || typeof icsText !== 'string') return [];
  const unfolded = icsText.replace(/\r?\n[ \t]/g, '');
  const blocks = unfolded.split('BEGIN:VEVENT').slice(1);
  const events = [];
  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i].split('END:VEVENT')[0];
    const summaryMatch = block.match(/^SUMMARY(?:;[^:]*)?:(.*)$/m);
    const dtStartMatch = block.match(/^DTSTART(?:;[^:]*)?:(.*)$/m);
    if (!summaryMatch || !dtStartMatch) continue;
    const rawDate = dtStartMatch[1].trim();
    const m = rawDate.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/);
    if (!m) continue;
    events.push({
      id: `ics-${i}-${rawDate}`,
      title: summaryMatch[1].trim(),
      date: `${m[1]}-${m[2]}-${m[3]}`,
      time: m[4] && m[5] ? `${m[4]}:${m[5]}` : '09:00',
    });
  }
  return events;
}

module.exports = {
  ALL_TOOL_IDS,
  ANIMATION_PRIORITY,
  DEFAULT_CURRENCY_RATES,
  enqueueNotchAnimation,
  resolveEyeEmotion,
  isProtectedClipboardFormat,
  tickTimerState,
  convertUnit,
  parseSimpleIcs,
};
