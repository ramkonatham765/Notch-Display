import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCompactMinutes, formatDuration, tickTimerState } from './timers';
import { TimerState } from '../types/vayli';

const basePomodoro: TimerState = {
  mode: 'pomodoro',
  phase: 'focus',
  sessionIndex: 2,
  totalSessions: 4,
  remainingSeconds: 2,
  elapsedSeconds: 0,
  running: true,
  focusMinutes: 25,
  breakMinutes: 5,
  countdownMinutes: 10,
  waterReminderEnabled: true,
  waterIntervalMinutes: 45,
};

test('formats durations cleanly with zero-padded mm:ss', () => {
  assert.equal(formatDuration(1080), '18:00');
  assert.equal(formatDuration(3665), '1:01:05');
  assert.equal(formatCompactMinutes(1070), '18m');
});

test('ticks pomodoro focus into break phase on completion', () => {
  const step1 = tickTimerState(basePomodoro);
  assert.equal(step1.completedPhase, false);
  assert.equal(step1.next.remainingSeconds, 1);

  const step2 = tickTimerState(step1.next);
  assert.equal(step2.completedPhase, true);
  assert.equal(step2.next.phase, 'break');
  assert.equal(step2.next.remainingSeconds, 300);
  assert.equal(step2.next.running, false);
});

test('stopwatch increments elapsedSeconds when running', () => {
  const sw: TimerState = { ...basePomodoro, mode: 'stopwatch', elapsedSeconds: 10 };
  const res = tickTimerState(sw);
  assert.equal(res.next.elapsedSeconds, 11);
});
