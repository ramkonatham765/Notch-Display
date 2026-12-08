import React, { useEffect, useState } from 'react';
import {
  AlarmClock,
  Droplets,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  CalendarEvent,
  NotchTaskAnimation,
  TimerMode,
  TimerState,
} from '../../types/vayli';
import { formatDuration } from '../../utils/timers';

/* -------------------------------------------------------------------------- */
/* 9. TIMERS & FOCUS                                                          */
/* -------------------------------------------------------------------------- */
export const TimersTool: React.FC<{
  timer: TimerState;
  setTimer: React.Dispatch<React.SetStateAction<TimerState>>;
  onNotify: (title: string, body: string, taskAnimation?: NotchTaskAnimation) => void;
}> = ({ timer, setTimer, onNotify }) => {
  const switchMode = (mode: TimerMode) => {
    setTimer((prev) => ({
      ...prev,
      mode,
      running: false,
      remainingSeconds:
        mode === 'pomodoro'
          ? prev.focusMinutes * 60
          : mode === 'countdown'
          ? prev.countdownMinutes * 60
          : 0,
      elapsedSeconds: 0,
    }));
  };

  const toggleRun = () => {
    setTimer((prev) => ({ ...prev, running: !prev.running }));
  };

  const resetTimer = () => {
    setTimer((prev) => ({
      ...prev,
      running: false,
      phase: 'focus',
      remainingSeconds:
        prev.mode === 'pomodoro'
          ? prev.focusMinutes * 60
          : prev.mode === 'countdown'
          ? prev.countdownMinutes * 60
          : 0,
      elapsedSeconds: 0,
    }));
  };

  const displaySeconds =
    timer.mode === 'stopwatch' ? timer.elapsedSeconds : timer.remainingSeconds;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
      <div className="md:col-span-7 flex flex-col justify-between rounded-xl border border-white/10 bg-[#111114] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex rounded-lg border border-white/10 bg-[#09090B] p-0.5">
            {(['pomodoro', 'countdown', 'stopwatch'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                className={`rounded-md px-3 py-1 text-xs capitalize whitespace-nowrap shrink-0 ${
                  timer.mode === m
                    ? 'bg-white text-black font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          {timer.mode === 'pomodoro' && (
            <span className="text-xs text-slate-400">
              Session {timer.sessionIndex} of {timer.totalSessions} ·{' '}
              <span className="capitalize text-sky-300">{timer.phase}</span>
            </span>
          )}
        </div>

        <div className="my-5 text-center">
          <p
            data-testid="timer-display"
            className="font-mono text-5xl font-semibold tracking-tight tabular-nums text-white"
          >
            {formatDuration(displaySeconds)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            Minutes left appear directly in the top notch while running
          </p>
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={toggleRun}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2 text-xs font-semibold text-black hover:bg-slate-200"
          >
            {timer.running ? (
              <>
                <Pause className="h-3.5 w-3.5" /> Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" /> Start
              </>
            )}
          </button>
          <button
            type="button"
            onClick={resetTimer}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#18181D] px-4 py-2 text-xs text-slate-200 hover:border-white/25"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="md:col-span-5 flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#111114] p-4">
        <div className="space-y-3">
          <h4 className="text-xs font-semibold text-slate-200">Session, Alarm & Water Nudges</h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label className="space-y-1">
              <span className="text-slate-400">Focus (min)</span>
              <input
                type="number"
                min={5}
                max={90}
                value={timer.focusMinutes}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 25);
                  setTimer((prev) => ({
                    ...prev,
                    focusMinutes: val,
                    remainingSeconds:
                      prev.mode === 'pomodoro' && !prev.running
                        ? val * 60
                        : prev.remainingSeconds,
                  }));
                }}
                className="w-full rounded-md border border-white/10 bg-[#09090B] px-2.5 py-1.5 font-mono tabular-nums text-slate-100"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Break (min)</span>
              <input
                type="number"
                min={1}
                max={30}
                value={timer.breakMinutes}
                onChange={(e) =>
                  setTimer((prev) => ({
                    ...prev,
                    breakMinutes: Math.max(1, Number(e.target.value) || 5),
                  }))
                }
                className="w-full rounded-md border border-white/10 bg-[#09090B] px-2.5 py-1.5 font-mono tabular-nums text-slate-100"
              />
            </label>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-white/10 bg-[#151519] px-3 py-2 text-xs">
            <span className="flex items-center gap-2 text-slate-200">
              <Droplets className="h-3.5 w-3.5 text-sky-400" />
              Gentle water reminder (every {timer.waterIntervalMinutes}m)
            </span>
            <input
              type="checkbox"
              checked={timer.waterReminderEnabled}
              onChange={(e) =>
                setTimer((prev) => ({
                  ...prev,
                  waterReminderEnabled: e.target.checked,
                }))
              }
              className="accent-sky-400"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() =>
              onNotify('Sip water', 'Time for a quick glass of water.', 'water')
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/25 bg-sky-500/10 px-2.5 py-2 text-xs font-medium text-sky-300 hover:bg-sky-500/20"
          >
            <Droplets className="h-3.5 w-3.5" />
            Water Bot
          </button>
          <button
            type="button"
            onClick={() =>
              onNotify('Alarm ringing!', 'Focus timer alarm alert.', 'alarm')
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-2 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
          >
            <AlarmClock className="h-3.5 w-3.5" />
            Test Alarm
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 10. CALENDAR                                                               */
/* -------------------------------------------------------------------------- */
export const CalendarTool: React.FC<{
  events: CalendarEvent[];
  setEvents: React.Dispatch<React.SetStateAction<CalendarEvent[]>>;
  onNotify: (title: string, body: string) => void;
}> = ({ events, setEvents, onNotify }) => {
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('15:30');
  const [kind, setKind] = useState<'event' | 'reminder'>('event');
  const [subUrl, setSubUrl] = useState('');
  const [subs, setSubs] = useState<string[]>(['Public Holidays (Built-in)']);

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      iso: d.toISOString().slice(0, 10),
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: d.getDate(),
      isToday: i === 0,
    };
  });

  const addEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const today = new Date().toISOString().slice(0, 10);
    setEvents((prev) => [
      {
        id: `cal-${Date.now()}`,
        title: title.trim(),
        dateISO: today,
        time,
        kind,
      },
      ...prev,
    ]);
    onNotify('Added to Calendar', `${title.trim()} at ${time}`);
    setTitle('');
  };

  const addSubscription = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subUrl.trim()) return;
    setSubs((prev) => [...prev, subUrl.trim()]);
    setSubUrl('');
  };

  const nextUp = events.find((ev) => ev.kind !== 'holiday') ?? events[0];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-7 gap-2">
        {weekDays.map((d) => (
          <div
            key={d.iso}
            className={`rounded-xl border px-2 py-2 text-center ${
              d.isToday
                ? 'border-sky-400/50 bg-sky-500/15 text-white'
                : 'border-white/10 bg-[#12161F] text-slate-400'
            }`}
          >
            <span className="block text-[11px]">{d.dayName}</span>
            <span className="mt-0.5 block font-mono text-sm font-semibold tabular-nums">
              {d.dayNum}
            </span>
          </div>
        ))}
      </div>

      {nextUp && (
        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#141A26] px-4 py-2.5 text-xs">
          <div>
            <span className="text-sky-300 font-medium">Up next · in 24m</span>
            <p className="mt-0.5 text-sm font-semibold text-white">{nextUp.title}</p>
          </div>
          <span className="font-mono tabular-nums text-slate-300">{nextUp.time}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="md:col-span-7 space-y-2 max-h-48 overflow-y-auto notch-scroll pr-1">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="flex items-center justify-between rounded-lg border border-white/10 bg-[#141821] px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-100">{ev.title}</p>
                <p className="text-[11px] text-slate-500">
                  {ev.dateISO} · {ev.kind}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono tabular-nums text-slate-300">{ev.time}</span>
                <button
                  type="button"
                  onClick={() =>
                    setEvents((prev) => prev.filter((item) => item.id !== ev.id))
                  }
                  aria-label={`Delete ${ev.title}`}
                  className="text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="md:col-span-5 space-y-3 rounded-xl border border-white/10 bg-[#12161F] p-3">
          <form onSubmit={addEvent} className="space-y-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="New event or reminder..."
              aria-label="Event title"
              className="w-full rounded-md border border-white/10 bg-[#0B0E14] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500"
            />
            <div className="flex gap-2">
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                aria-label="Event time"
                className="rounded-md border border-white/10 bg-[#0B0E14] px-2 py-1 text-xs font-mono text-slate-100"
              />
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as 'event' | 'reminder')}
                aria-label="Event type"
                className="flex-1 rounded-md border border-white/10 bg-[#0B0E14] px-2 py-1 text-xs text-slate-100"
              >
                <option value="event">Event</option>
                <option value="reminder">Reminder</option>
              </select>
              <button
                type="submit"
                className="rounded-md bg-sky-500 px-3 py-1 text-xs font-medium text-slate-950 hover:bg-sky-400"
              >
                Add
              </button>
            </div>
          </form>

          <form onSubmit={addSubscription} className="border-t border-white/10 pt-2.5 space-y-1.5">
            <p className="text-[11px] text-slate-400">
              Subscribed: {subs.join(' · ')}
            </p>
            <div className="flex gap-1.5">
              <input
                type="url"
                value={subUrl}
                onChange={(e) => setSubUrl(e.target.value)}
                placeholder="Subscribe .ics link..."
                aria-label="Calendar subscription URL"
                className="flex-1 rounded-md border border-white/10 bg-[#0B0E14] px-2 py-1 text-xs text-slate-100 placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="rounded-md bg-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/15"
              >
                Subscribe
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 11. CLOCK                                                                  */
/* -------------------------------------------------------------------------- */
const CITY_CATALOG = [
  { id: 'ind', city: 'Bengaluru (India)', timeZone: 'Asia/Kolkata', label: 'IST · UTC+5:30' },
  { id: 'nyc', city: 'New York', timeZone: 'America/New_York', label: 'EST · UTC-5' },
  { id: 'lon', city: 'London', timeZone: 'Europe/London', label: 'GMT · UTC+0' },
  { id: 'tok', city: 'Tokyo', timeZone: 'Asia/Tokyo', label: 'JST · UTC+9' },
  { id: 'sfo', city: 'San Francisco', timeZone: 'America/Los_Angeles', label: 'PST · UTC-8' },
  { id: 'syd', city: 'Sydney', timeZone: 'Australia/Sydney', label: 'AEDT · UTC+11' },
];

export const ClockTool: React.FC = () => {
  const [now, setNow] = useState(() => new Date());
  const [activeIds, setActiveIds] = useState<string[]>(['ind', 'nyc', 'lon', 'tok']);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const toggleCity = (id: string) => {
    setActiveIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#12161F] px-4 py-3">
        <div>
          <p className="text-xs text-slate-400">Local System Clock</p>
          <p className="text-sm font-medium text-slate-200">
            {now.toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
            })}
          </p>
        </div>
        <p className="font-mono text-3xl font-semibold tabular-nums text-white">
          {now.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {CITY_CATALOG.filter((c) => activeIds.includes(c.id)).map((c) => {
          const timeStr = new Intl.DateTimeFormat('en-US', {
            timeZone: c.timeZone,
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }).format(now);
          const hourNum = Number(timeStr.split(':')[0]);
          const isDay = hourNum >= 6 && hourNum < 19;
          return (
            <div
              key={c.id}
              className="rounded-xl border border-white/10 bg-[#141821] p-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-200 truncate">
                  {c.city}
                </span>
                {isDay ? (
                  <Sun className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-sky-300 shrink-0" />
                )}
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-white">
                {timeStr}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">{c.label}</p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-slate-500 mr-1">Cities:</span>
        {CITY_CATALOG.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => toggleCity(c.id)}
            className={`rounded-md px-2.5 py-1 transition-colors ${
              activeIds.includes(c.id)
                ? 'bg-sky-500/20 text-sky-300'
                : 'bg-white/5 text-slate-400 hover:text-slate-200'
            }`}
          >
            {c.city.split(' ')[0]}
          </button>
        ))}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 12. SCREEN TIME                                                            */
/* -------------------------------------------------------------------------- */
const WEEKLY_TOTALS = [
  { day: 'Mon', mins: 310 },
  { day: 'Tue', mins: 285 },
  { day: 'Wed', mins: 342 },
  { day: 'Thu', mins: 245 },
  { day: 'Fri', mins: 298 },
  { day: 'Sat', mins: 190 },
  { day: 'Today', mins: 264 },
];

const APP_USAGE = [
  { app: 'VS Code', mins: 112, pct: 42 },
  { app: 'Microsoft Edge', mins: 74, pct: 28 },
  { app: 'Figma', mins: 46, pct: 18 },
  { app: 'Windows Terminal', mins: 32, pct: 12 },
];

export const ScreenTimeTool: React.FC<{
  onNotify: (title: string, body: string) => void;
}> = ({ onNotify }) => {
  const [dailyLimitHours, setDailyLimitHours] = useState(5);
  const todayMins = 264; // 4h 24m
  const limitMins = dailyLimitHours * 60;
  const overLimit = todayMins >= limitMins;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
      <div className="md:col-span-6 flex flex-col justify-between rounded-xl border border-white/10 bg-[#12161F] p-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-slate-400">Today on this PC (local only)</p>
            <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-white">
              4h 24m
            </p>
          </div>
          <span
            className={`text-xs font-medium ${
              overLimit ? 'text-amber-400' : 'text-emerald-400'
            }`}
          >
            {overLimit ? 'Limit Reached' : `${Math.round((limitMins - todayMins) / 60 * 10) / 10}h left`}
          </span>
        </div>

        <div className="mt-4 flex items-end justify-between gap-2 h-28 pt-2">
          {WEEKLY_TOTALS.map((d) => {
            const hPct = Math.round((d.mins / 360) * 100);
            const isToday = d.day === 'Today';
            return (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex h-20 w-full items-end justify-center">
                  <div
                    className={`w-full max-w-[26px] rounded-t-md transition-all ${
                      isToday ? 'bg-sky-400' : 'bg-slate-700'
                    }`}
                    style={{ height: `${hPct}%` }}
                  />
                </div>
                <span className="text-[11px] text-slate-400">{d.day}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
          <label className="flex items-center gap-2 text-slate-300">
            <span>Daily limit (hrs):</span>
            <input
              type="number"
              min={1}
              max={16}
              value={dailyLimitHours}
              onChange={(e) => {
                const next = Math.max(1, Number(e.target.value) || 5);
                setDailyLimitHours(next);
                if (todayMins >= next * 60) {
                  onNotify('Screen Time Limit', `You reached your ${next}h daily limit.`);
                }
              }}
              className="w-14 rounded border border-white/10 bg-[#0B0E14] px-2 py-1 font-mono tabular-nums text-white"
            />
          </label>
          <button
            type="button"
            onClick={() =>
              onNotify('Screen Time Nudge', '4h 24m logged today — take a 5 minute stretch.')
            }
            className="text-sky-300 hover:underline"
          >
            Test Nudge
          </button>
        </div>
      </div>

      <div className="md:col-span-6 space-y-2.5 rounded-xl border border-white/10 bg-[#12161F] p-4">
        <h4 className="text-xs font-semibold text-slate-200">Time per App Today</h4>
        {APP_USAGE.map((item) => {
          const hrs = Math.floor(item.mins / 60);
          const mins = item.mins % 60;
          return (
            <div key={item.app} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-200">{item.app}</span>
                <span className="font-mono tabular-nums text-slate-400">
                  {hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full bg-sky-400/80"
                  style={{ width: `${item.pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
