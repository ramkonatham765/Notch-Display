/**
 * Main-process Scheduler:
 * Runs Pomodoro/Countdown/Stopwatch, Water Reminder intervals, Calendar Reminders,
 * and User Alarms reliably in the main process even when the notch is collapsed or restarted.
 */
'use strict';

const EventEmitter = require('events');
const { tickTimerState } = require('./logic');

class SchedulerService extends EventEmitter {
  constructor(storage) {
    super();
    this.storage = storage;
    this._tickHandle = null;
    this._lastWaterTick = Date.now();
  }

  start() {
    this._tickHandle = setInterval(() => this._tick(), 1000);
  }

  stop() {
    if (this._tickHandle) clearInterval(this._tickHandle);
    this._tickHandle = null;
  }

  _tick() {
    // 1. Timer / Pomodoro
    const currentTimer = this.storage.store.get('timerState');
    if (currentTimer && currentTimer.running) {
      const { timer: nextTimer, event } = tickTimerState(currentTimer);
      this.storage.store.set('timerState', nextTimer);
      this.emit('timerUpdate', nextTimer);

      if (event === 'focus_complete') {
        this.emit('notchEvent', {
          kind: 'timerFinish',
          durationMs: 7000,
          payload: { title: 'Focus session complete!', body: 'Take a break.' },
        });
      } else if (event === 'countdown_complete' || event === 'break_complete') {
        this.emit('notchEvent', {
          kind: 'alarm',
          durationMs: 30000,
          payload: {
            title: event === 'break_complete' ? 'Break finished!' : 'Timer finished!',
            body: 'Ready for the next task.',
          },
        });
      }
    }

    // 2. Water reminder interval
    const waterCfg = this.storage.store.get('waterSettings');
    if (waterCfg && waterCfg.enabled) {
      const intervalMs = Math.max(1, Number(waterCfg.intervalMinutes || 45)) * 60 * 1000;
      if (Date.now() - this._lastWaterTick >= intervalMs) {
        this._lastWaterTick = Date.now();
        this.emit('notchEvent', {
          kind: 'water',
          durationMs: 25000,
          payload: {
            title: 'Time to hydrate',
            body: `Goal: ${this.storage.getWaterCountToday()}/${waterCfg.dailyGoalGlasses} glasses today`,
          },
        });
      }
    }

    // 3. Calendar reminders + user alarms (once per minute check on HH:MM)
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const currentMinuteKey = `${todayStr} ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const events = this.storage.store.get('calendarEvents') || [];
    let eventsChanged = false;
    for (const ev of events) {
      if (ev.date !== todayStr || !ev.time) continue;
      const [hh, mm] = ev.time.split(':').map(Number);
      if (!Number.isFinite(hh) || !Number.isFinite(mm)) continue;
      const evMs = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0).getTime();
      const diffMin = Math.round((evMs - now.getTime()) / 60000);
      const remindAt = Number(ev.remindMinutesBefore ?? 5);
      if (diffMin <= remindAt && diffMin >= 0 && ev.notifiedKey !== todayStr) {
        ev.notifiedKey = todayStr;
        eventsChanged = true;
        this.emit('notchEvent', {
          kind: 'calendar',
          durationMs: 12000,
          payload: {
            title: ev.title,
            minutesLeft: diffMin,
          },
        });
      }
    }
    if (eventsChanged) this.storage.store.set('calendarEvents', events);

    const alarms = this.storage.store.get('alarms') || [];
    let alarmsChanged = false;
    for (const alarm of alarms) {
      if (!alarm.enabled) continue;
      const alarmMinuteKey = `${todayStr} ${alarm.time}`;
      if (alarmMinuteKey === currentMinuteKey && alarm.lastFired !== currentMinuteKey) {
        alarm.lastFired = currentMinuteKey;
        alarmsChanged = true;
        this.emit('notchEvent', {
          kind: 'alarm',
          durationMs: 45000,
          payload: {
            alarmId: alarm.id,
            title: alarm.label || 'Alarm',
            body: `Scheduled for ${alarm.time}`,
          },
        });
      }
    }
    if (alarmsChanged) this.storage.store.set('alarms', alarms);
  }

  snoozeAlarm(minutes = 5) {
    const snoozeDate = new Date(Date.now() + minutes * 60000);
    const time = `${String(snoozeDate.getHours()).padStart(2, '0')}:${String(
      snoozeDate.getMinutes()
    ).padStart(2, '0')}`;
    const alarms = [...(this.storage.store.get('alarms') || [])];
    alarms.push({
      id: `snooze-${Date.now()}`,
      label: 'Snoozed Alarm',
      time,
      enabled: true,
      lastFired: '',
    });
    this.storage.store.set('alarms', alarms);
    return alarms;
  }

  triggerTestEvent(kind) {
    if (kind === 'water') {
      this._lastWaterTick = Date.now();
      this.emit('notchEvent', {
        kind: 'water',
        durationMs: 25000,
        payload: { title: 'Drink water!', body: 'Tap "I drank" to log hydration.' },
      });
    } else if (kind === 'alarm') {
      this.emit('notchEvent', {
        kind: 'alarm',
        durationMs: 45000,
        payload: { title: 'Alarm ringing!', body: 'Tap Snooze or Dismiss.' },
      });
    } else if (kind === 'calendar') {
      this.emit('notchEvent', {
        kind: 'calendar',
        durationMs: 10000,
        payload: { title: 'Design Review', minutesLeft: 5 },
      });
    } else if (kind === 'notification') {
      this.emit('notchEvent', {
        kind: 'notification',
        durationMs: 5000,
        payload: {
          appName: 'Windows Mail',
          title: 'Build Complete',
          body: 'NotchBar installer finished packaging.',
        },
      });
    } else if (kind === 'charging') {
      this.emit('notchEvent', { kind: 'charging', durationMs: 4500, payload: {} });
    } else if (kind === 'lowBattery') {
      this.emit('notchEvent', { kind: 'lowBattery', durationMs: 7000, payload: { percent: 11 } });
    }
  }
}

module.exports = { SchedulerService };
