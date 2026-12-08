import React from 'react';
import {
  AlarmClock,
  BatteryCharging,
  Bell,
  Clock,
  Droplets,
  Eye,
  PanelTop,
  Sparkles,
} from 'lucide-react';
import {
  BatteryTelemetry,
  EyeMood,
  NotchDisplayMode,
  NotchNotification,
  NotchTaskAnimation,
  ToolId,
} from '../types/vayli';
import { WALLPAPER_URL } from '../data/seedData';
import { ToolCollectionManager } from './ToolCollectionManager';

interface DesktopCanvasProps {
  displayMode: NotchDisplayMode;
  setDisplayMode: (mode: NotchDisplayMode) => void;
  enabledTools: ToolId[];
  activeTool: ToolId;
  onToggleTool: (id: ToolId) => void;
  onOpenTool: (id: ToolId) => void;
  onOpenNotch: () => void;
  manualMood: EyeMood | 'auto';
  setManualMood: (mood: EyeMood | 'auto') => void;
  battery: BatteryTelemetry;
  onToggleCharging: () => void;
  onTriggerNotification: (
    title: string,
    body: string,
    source: string,
    severity?: NotchNotification['severity'],
    actionToolId?: ToolId,
    taskAnimation?: NotchTaskAnimation
  ) => void;
  now: Date;
  unreadCount: number;
}

const MOODS: { id: EyeMood | 'auto'; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'curious', label: 'Curious' },
  { id: 'focused', label: 'Focused' },
  { id: 'happy', label: 'Happy' },
  { id: 'alert', label: 'Alert' },
  { id: 'sleepy', label: 'Sleepy' },
];

export const DesktopCanvas: React.FC<DesktopCanvasProps> = ({
  displayMode,
  setDisplayMode,
  enabledTools,
  activeTool,
  onToggleTool,
  onOpenTool,
  onOpenNotch,
  manualMood,
  setManualMood,
  battery,
  onToggleCharging,
  onTriggerNotification,
  now,
  unreadCount,
}) => {
  const batteryPct = Math.max(0, Math.min(100, Math.round(battery.level)));
  const timeStr = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const dateStr = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden pb-16 pt-20">
      {/* Desktop Wallpaper Backdrop */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <img
          src={WALLPAPER_URL}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#07090D]/80 via-[#0B0E14]/70 to-[#080A0F]/95" />
      </div>

      <main className="mx-auto max-w-[1160px] px-4 sm:px-8 space-y-10">
        {/* Hero / Workspace Intro + Live Notch Controls */}
        <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0F131C]/85 p-6 backdrop-blur-md">
            <div>
              <p className="text-xs font-medium text-sky-300">
                Vayli for Windows · {enabledTools.length} of 18 tools active
              </p>
              <h1
                className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                Eighteen everyday tools anchored to your top eye notch.
              </h1>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-300">
                Choose between the minimal Eye Notch or the Battery + Time Notch at the top of your screen. Trigger reminders to watch the notch bot animate for each task.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenNotch}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-black hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                <PanelTop className="h-4 w-4" />
                Open Notch Panel
              </button>
              <button
                type="button"
                onClick={() => onOpenTool('home')}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-slate-100 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                Explore Home
              </button>
              <span className="text-xs text-slate-400">
                Shortcut: Alt + V
              </span>
            </div>
          </div>

          {/* Interactive Notch Mode, Eye Expression & Task Animation Triggers */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#0F131C]/85 p-6 backdrop-blur-md">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">
                  Notch Style & Task Animations
                </h2>
                <span className="text-xs text-slate-400">
                  {battery.isLiveApi ? 'Live Battery API' : 'Desktop Simulator'}
                </span>
              </div>

              {/* Primary 2-Option Compact Notch Mode Switcher */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDisplayMode('eye-only')}
                  data-testid="desktop-mode-eye-only"
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    displayMode === 'eye-only'
                      ? 'border-white bg-white text-black font-semibold'
                      : 'border-white/10 bg-[#151A24] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Eye Notch Only
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMode('battery-time')}
                  data-testid="desktop-mode-battery-time"
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    displayMode === 'battery-time'
                      ? 'border-white bg-white text-black font-semibold'
                      : 'border-white/10 bg-[#151A24] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  Battery + Time
                </button>
              </div>

              {/* Eye Mood Selector */}
              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Eye className="h-3.5 w-3.5 text-sky-400" />
                  Eye expression
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {MOODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setManualMood(m.id)}
                      className={`rounded-lg px-2.5 py-1 text-xs transition-colors whitespace-nowrap shrink-0 ${
                        manualMood === m.id
                          ? 'bg-sky-500/20 text-sky-300 font-medium'
                          : 'bg-white/5 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Task-Related Animation Triggers */}
            <div className="space-y-2 border-t border-white/10 pt-3.5">
              <p className="text-xs text-slate-400">
                Trigger task-related notch animations
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onTriggerNotification(
                      'Sip water',
                      'Hydration break — drink a glass of water.',
                      'Timers & Focus',
                      'info',
                      'timers',
                      'water'
                    )
                  }
                  data-testid="trigger-water-btn"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/25 bg-sky-500/10 px-3 py-1.5 text-xs text-sky-200 hover:bg-sky-500/20 whitespace-nowrap shrink-0"
                >
                  <Droplets className="h-3.5 w-3.5 text-sky-400" />
                  Drink Water
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onTriggerNotification(
                      'Alarm ringing!',
                      'Your focus alarm just went off.',
                      'Timers & Focus',
                      'warning',
                      'timers',
                      'alarm'
                    )
                  }
                  data-testid="trigger-alarm-btn"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200 hover:bg-amber-500/20 whitespace-nowrap shrink-0"
                >
                  <AlarmClock className="h-3.5 w-3.5 text-amber-300" />
                  Ring Alarm
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onTriggerNotification(
                      'Design Review in 5m',
                      'Join team call in Calendar.',
                      'Calendar',
                      'info',
                      'calendar',
                      'calendar'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#151A24] px-3 py-1.5 text-xs text-slate-200 hover:border-sky-400/40 whitespace-nowrap shrink-0"
                >
                  <Bell className="h-3.5 w-3.5 text-slate-300" />
                  Calendar Alert
                </button>
                <button
                  type="button"
                  onClick={onToggleCharging}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#151A24] px-3 py-1.5 text-xs text-slate-200 hover:border-emerald-400/40 whitespace-nowrap shrink-0"
                >
                  <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
                  {battery.charging ? 'Unplug' : 'Charge'} ({batteryPct}%)
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Full 18-Tool Collection */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold text-white">The collection</h2>
              <p className="text-sm text-slate-400">
                Switch on the tools you use; the rest stay out of sight in the notch bar.
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-400">
              {enabledTools.length} / 18 enabled
            </span>
          </div>

          <ToolCollectionManager
            enabledTools={enabledTools}
            onToggleTool={onToggleTool}
            onOpenTool={onOpenTool}
            activeTool={activeTool}
          />
        </section>
      </main>

      {/* Subtle Windows-style Bottom Taskbar */}
      <footer className="fixed bottom-0 inset-x-0 z-40 flex h-11 items-center justify-between border-t border-white/10 bg-[#090B10]/90 px-4 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenNotch}
            className="inline-flex items-center gap-2 rounded-md px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            Vayli Notch
          </button>
          <span className="hidden sm:inline text-xs text-slate-500">·</span>
          <button
            type="button"
            onClick={() => onOpenTool('message')}
            className="hidden sm:inline text-xs text-slate-400 hover:text-slate-200 whitespace-nowrap shrink-0"
          >
            Set Notch Message
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-300">
          <button
            type="button"
            onClick={() => onOpenTool('system')}
            className="font-mono tabular-nums hover:text-white whitespace-nowrap shrink-0"
          >
            {batteryPct}% {battery.charging ? 'AC' : 'BAT'}
          </button>
          <button
            type="button"
            onClick={() => onOpenTool('clock')}
            className="inline-flex items-center gap-1.5 font-mono tabular-nums hover:text-white whitespace-nowrap shrink-0"
          >
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span>{timeStr}</span>
            <span className="hidden sm:inline">· {dateStr}</span>
          </button>
          <button
            type="button"
            onClick={onOpenNotch}
            aria-label={`Tray notifications: ${unreadCount} unread`}
            className="inline-flex items-center gap-1 font-mono tabular-nums hover:text-white whitespace-nowrap shrink-0"
          >
            <Bell className="h-3.5 w-3.5 text-slate-400" />
            {unreadCount}
          </button>
        </div>
      </footer>
    </div>
  );
};
