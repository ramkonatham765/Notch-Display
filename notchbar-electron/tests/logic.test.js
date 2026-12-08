'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  ALL_TOOL_IDS,
  enqueueNotchAnimation,
  resolveEyeEmotion,
  isProtectedClipboardFormat,
  tickTimerState,
  convertUnit,
  parseSimpleIcs,
} = require('../services/logic');

test('exposes all 18 NotchBar tool IDs', () => {
  assert.equal(ALL_TOOL_IDS.length, 18);
});

test('animation queue prioritizes alarm above notification and water', () => {
  let q = [];
  q = enqueueNotchAnimation(q, { kind: 'water' });
  q = enqueueNotchAnimation(q, { kind: 'notification' });
  q = enqueueNotchAnimation(q, { kind: 'alarm' });
  assert.equal(q[0].kind, 'alarm');
  assert.equal(q[1].kind, 'notification');
  assert.equal(q[2].kind, 'water');
});

test('eye emotion state machine handles drinking, alarm, low battery, and sleepy idle', () => {
  assert.equal(resolveEyeEmotion({ activeAnimation: { kind: 'water' } }), 'drinking');
  assert.equal(resolveEyeEmotion({ activeAnimation: { kind: 'alarm' } }), 'alert');
  assert.equal(resolveEyeEmotion({ activeAnimation: { kind: 'charging' } }), 'love');
  assert.equal(
    resolveEyeEmotion({ activeAnimation: null, hasBattery: true, charging: false, batteryLevel: 12 }),
    'angry'
  );
  assert.equal(
    resolveEyeEmotion({ activeAnimation: null, hasBattery: true, charging: true, batteryLevel: 90, idleMs: 130000 }),
    'sleepy'
  );
});

test('detects Windows password-manager clipboard formats', () => {
  assert.equal(
    isProtectedClipboardFormat(['text/plain', 'ExcludeClipboardContentFromMonitorProcessing']),
    true
  );
  assert.equal(isProtectedClipboardFormat(['text/plain', 'text/html']), false);
});

test('pomodoro transitions cleanly from focus to break at 0 seconds', () => {
  const { timer, event } = tickTimerState({
    mode: 'pomodoro',
    phase: 'focus',
    focusMinutes: 25,
    breakMinutes: 5,
    remainingSeconds: 1,
    running: true,
  });
  assert.equal(event, 'focus_complete');
  assert.equal(timer.phase, 'break');
  assert.equal(timer.remainingSeconds, 300);
});

test('unit converter handles currency, length, and temperature accurately', () => {
  assert.equal(Math.round(convertUnit('currency', 100, 'USD', 'INR')), 8460);
  assert.equal(Number(convertUnit('length', 10, 'ft', 'cm').toFixed(1)), 304.8);
  assert.equal(Math.round(convertUnit('temperature', 100, 'C', 'F')), 212);
});

test('parses simple RFC 5545 .ics calendar events', () => {
  const sample = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT',
    'SUMMARY:Product Sync',
    'DTSTART:20261208T143000Z',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const events = parseSimpleIcs(sample);
  assert.equal(events.length, 1);
  assert.equal(events[0].title, 'Product Sync');
  assert.equal(events[0].date, '2026-12-08');
  assert.equal(events[0].time, '14:30');
});
