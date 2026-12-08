import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VAYLI_TOOLS,
  computeEyeGaze,
  deriveEyeMood,
  deriveTaskAnimation,
  estimateConvertedBytes,
  formatBatteryStatus,
  formatBytes,
} from './notch';

test('includes all 18 Vayli tools across 5 categories', () => {
  assert.equal(VAYLI_TOOLS.length, 18);
  const categories = new Set(VAYLI_TOOLS.map((t) => t.category));
  assert.equal(categories.size, 5);
});

test('computes clamped eye gaze offsets', () => {
  const right = computeEyeGaze(1200, 20, 720, 20, 4.5);
  assert.ok(right.dx > 4 && right.dx <= 4.5);
  assert.equal(right.dy, 0);

  const center = computeEyeGaze(720, 20, 720, 20, 4.5);
  assert.equal(center.dx, 0);
  assert.equal(center.dy, 0);
});

test('derives eye mood based on notifications, timer, and charging', () => {
  assert.equal(
    deriveEyeMood({
      unreadNotifications: 2,
      timerRunning: true,
      charging: true,
      manualMood: 'auto',
    }),
    'alert'
  );
  assert.equal(
    deriveEyeMood({
      unreadNotifications: 0,
      timerRunning: true,
      charging: false,
      manualMood: 'auto',
    }),
    'focused'
  );
  assert.equal(
    deriveEyeMood({
      unreadNotifications: 0,
      timerRunning: false,
      charging: true,
      manualMood: 'auto',
    }),
    'happy'
  );
});

test('derives task-specific notch animation from notifications', () => {
  assert.equal(deriveTaskAnimation(null), 'none');
  assert.equal(
    deriveTaskAnimation({
      id: '1',
      title: 'Hydration break',
      body: 'Drink water now',
      source: 'Timers',
      timestamp: 1,
      severity: 'info',
      read: false,
    }),
    'water'
  );
  assert.equal(
    deriveTaskAnimation({
      id: '2',
      title: 'Wake-up Alarm',
      body: 'Time is up',
      source: 'Timers',
      timestamp: 1,
      severity: 'warning',
      read: false,
    }),
    'alarm'
  );
  assert.equal(
    deriveTaskAnimation({
      id: '3',
      title: 'Design Review',
      body: 'Starting in 5 minutes',
      source: 'Calendar',
      timestamp: 1,
      severity: 'info',
      read: false,
    }),
    'calendar'
  );
});

test('formats battery and estimates byte savings', () => {
  assert.equal(
    formatBatteryStatus({ level: 84.4, charging: true, isLiveApi: false }),
    '84% Charging'
  );
  const jpgEst = estimateConvertedBytes(2_000_000, 'jpg', 80);
  assert.ok(jpgEst < 2_000_000);
  assert.equal(formatBytes(1536), '1.5 KB');
});
