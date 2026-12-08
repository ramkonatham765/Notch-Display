import React, { useEffect, useState } from 'react';
import {
  BatteryCharging,
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import {
  BatteryTelemetry,
  ClipboardItem,
  MessageColorTheme,
  MessageMotion,
  NotchMessageBanner,
  NoteEntry,
  TimerState,
  ToolId,
} from '../../types/vayli';
import { formatDuration } from '../../utils/timers';

/* -------------------------------------------------------------------------- */
/* 13. HOME (UNIFIED DAY PANEL)                                               */
/* -------------------------------------------------------------------------- */
export const HomeTool: React.FC<{
  timer: TimerState;
  setTimer: React.Dispatch<React.SetStateAction<TimerState>>;
  clipboard: ClipboardItem[];
  notes: NoteEntry[];
  battery: BatteryTelemetry;
  onOpenTool: (id: ToolId) => void;
}> = ({ timer, setTimer, clipboard, notes, battery, onOpenTool }) => {
  const [playing, setPlaying] = useState(true);
  const [trackIdx, setTrackIdx] = useState(0);
  const tracks = [
    { title: 'Midnight Focus Tape', artist: 'Kiasmos · Lo-Fi Studio' },
    { title: 'Rain on Glass', artist: 'Nils Frahm · Ambient' },
    { title: 'Quiet Keystrokes', artist: 'Tokyo Minimalists' },
  ];
  const currentTrack = tracks[trackIdx];

  const latestClip = clipboard[0];
  const pinnedNote = notes.find((n) => n.pinned) ?? notes[0];
  const doneCount = pinnedNote?.checklist.filter((c) => c.done).length ?? 0;

  const rings = [
    { label: 'CPU', pct: 34, color: '#FFFFFF' },
    { label: 'RAM', pct: 62, color: '#FFFFFF' },
    { label: 'DISK', pct: 48, color: '#FFFFFF' },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
      {/* Screen time + System Rings */}
      <div className="md:col-span-4 flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111114] p-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onOpenTool('screentime')}
            className="text-left hover:opacity-85 transition-opacity"
          >
            <span className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">Screen Time</span>
            <p className="mt-0.5 font-mono text-2xl font-semibold tabular-nums text-white">
              4h 24m
            </p>
          </button>
          <button
            type="button"
            onClick={() => onOpenTool('weather')}
            className="text-right hover:opacity-85 transition-opacity"
          >
            <span className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">San Francisco</span>
            <p className="mt-0.5 font-mono text-2xl font-semibold tabular-nums text-white">
              18°
            </p>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.08] pt-3.5">
          {rings.map((r) => {
            const circ = 2 * Math.PI * 16;
            const offset = circ - (r.pct / 100) * circ;
            return (
              <button
                key={r.label}
                type="button"
                onClick={() => onOpenTool('system')}
                className="flex flex-col items-center gap-1.5 hover:opacity-85 transition-opacity"
              >
                <div className="relative flex items-center justify-center">
                  <svg viewBox="0 0 40 40" className="h-12 w-12 -rotate-90">
                    <circle
                      cx="20"
                      cy="20"
                      r="16"
                      fill="none"
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth="3.5"
                    />
                    <circle
                      cx="20"
                      cy="20"
                      r="16"
                      fill="none"
                      stroke={r.color}
                      strokeWidth="3.5"
                      strokeDasharray={circ}
                      strokeDashoffset={offset}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute font-mono text-[10px] font-semibold tabular-nums text-white">
                    {r.pct}%
                  </span>
                </div>
                <span className="font-mono text-[10px] tracking-wide text-slate-400">
                  {r.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Focus Timer + Now Playing */}
      <div className="md:col-span-4 flex flex-col justify-between gap-3">
        <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
              Focus · {timer.sessionIndex}/{timer.totalSessions}
            </span>
            <button
              type="button"
              onClick={() => onOpenTool('timers')}
              className="text-xs text-slate-300 hover:text-white hover:underline"
            >
              Open
            </button>
          </div>
          <div className="mt-2.5 flex items-center justify-between">
            <div>
              <span className="font-mono text-2xl font-semibold tabular-nums text-white">
                {formatDuration(
                  timer.mode === 'stopwatch'
                    ? timer.elapsedSeconds
                    : timer.remainingSeconds
                )}
              </span>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {timer.running ? 'Session active' : 'Ready'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTimer((prev) => ({ ...prev, running: !prev.running }))}
              aria-label={timer.running ? 'Pause focus timer' : 'Start focus timer'}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#242429] text-white hover:bg-white hover:text-black transition-colors"
            >
              {timer.running ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 ml-0.5" />
              )}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">Now Playing</p>
              <p className="mt-0.5 truncate text-xs font-semibold text-white">
                {currentTrack.title}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {currentTrack.artist}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? 'Pause music' : 'Play music'}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-100 hover:bg-white/20"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setTrackIdx((i) => (i + 1) % tracks.length)}
                aria-label="Next track"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-100 hover:bg-white/20"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Latest Clipboard + Pinned Note + Battery */}
      <div className="md:col-span-4 flex flex-col justify-between gap-3">
        <button
          type="button"
          onClick={() => onOpenTool('clipboard')}
          className="rounded-2xl border border-white/[0.08] bg-[#111114] p-4 text-left hover:border-white/25 transition-colors"
        >
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-medium tracking-wide uppercase">Clipboard</span>
            <span>{latestClip?.sourceApp ?? 'Empty'}</span>
          </div>
          <p className="mt-1.5 line-clamp-2 text-xs text-slate-200">
            {latestClip?.content ?? 'No items copied yet.'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenTool('notes')}
          className="rounded-2xl border border-white/[0.08] bg-[#111114] p-4 text-left hover:border-white/25 transition-colors"
        >
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-medium tracking-wide uppercase">Notes</span>
            <span className="font-mono tabular-nums">
              {battery.level}% {battery.charging ? 'AC' : 'BAT'}
            </span>
          </div>
          <p className="mt-1.5 truncate text-xs font-semibold text-white">
            {pinnedNote?.title ?? 'No notes'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {pinnedNote?.checklist.length
              ? `${doneCount}/${pinnedNote.checklist.length} checklist items complete`
              : pinnedNote?.body.slice(0, 60)}
          </p>
        </button>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 14. SYSTEM                                                                 */
/* -------------------------------------------------------------------------- */
export const SystemTool: React.FC<{
  battery: BatteryTelemetry;
  onToggleCharging: () => void;
  onAdjustBattery: (level: number) => void;
}> = ({ battery, onToggleCharging, onAdjustBattery }) => {
  const [cpuHistory, setCpuHistory] = useState([28, 32, 30, 35, 42, 38, 31, 34, 29, 34]);
  const [ramHistory, setRamHistory] = useState([60, 61, 61, 62, 63, 62, 62, 61, 62, 62]);
  const [diskHistory, setDiskHistory] = useState([48, 48, 48, 49, 48, 48, 48, 48, 48, 48]);
  const [wifiDown, setWifiDown] = useState([124, 148, 132, 165, 178, 154, 162, 140]);
  const [volume, setVolume] = useState(64);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCpuHistory((prev) => [
        ...prev.slice(1),
        Math.max(12, Math.min(88, prev[prev.length - 1] + Math.round((Math.random() - 0.48) * 14))),
      ]);
      setRamHistory((prev) => [
        ...prev.slice(1),
        Math.max(40, Math.min(85, prev[prev.length - 1] + Math.round((Math.random() - 0.5) * 3))),
      ]);
      setDiskHistory((prev) => [
        ...prev.slice(1),
        Math.max(30, Math.min(75, prev[prev.length - 1] + (Math.random() > 0.7 ? 1 : 0))),
      ]);
      setWifiDown((prev) => [
        ...prev.slice(1),
        Math.max(60, Math.min(240, prev[prev.length - 1] + Math.round((Math.random() - 0.5) * 28))),
      ]);
    }, 1800);
    return () => window.clearInterval(id);
  }, []);

  const renderSpark = (vals: number[], stroke: string) => {
    const pts = vals
      .map((v, i) => `${(i * 140) / (vals.length - 1)},${44 - (v / 100) * 36}`)
      .join(' ');
    return (
      <svg viewBox="0 0 140 48" className="h-12 w-full">
        <polyline
          fill="none"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={pts}
        />
      </svg>
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: 'CPU Load', vals: cpuHistory, stroke: '#38BDF8', unit: '%' },
          { label: 'Memory (16 GB)', vals: ramHistory, stroke: '#34D399', unit: '%' },
          { label: 'Disk Activity', vals: diskHistory, stroke: '#A78BFA', unit: '%' },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-white/10 bg-[#12161F] p-3"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">{metric.label}</span>
              <span className="font-mono font-semibold tabular-nums text-white">
                {metric.vals[metric.vals.length - 1]}
                {metric.unit}
              </span>
            </div>
            {renderSpark(metric.vals, metric.stroke)}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-4 rounded-xl border border-white/10 bg-[#12161F] p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Wifi className="h-3.5 w-3.5 text-sky-400" /> Wi-Fi 6E
            </span>
            <span className="font-mono tabular-nums text-sky-300">
              {wifiDown[wifiDown.length - 1]} Mbps
            </span>
          </div>
          {renderSpark(
            wifiDown.map((v) => Math.round((v / 260) * 100)),
            '#38BDF8'
          )}
        </div>

        <div className="md:col-span-4 flex flex-col justify-between rounded-xl border border-white/10 bg-[#12161F] p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-slate-300">
              <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
              Battery
            </span>
            <span className="font-mono font-semibold tabular-nums text-white">
              {Math.round(battery.level)}%
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={100}
            value={Math.round(battery.level)}
            onChange={(e) => onAdjustBattery(Number(e.target.value))}
            aria-label="Simulate battery percentage"
            className="my-2 w-full accent-emerald-400"
          />
          <button
            type="button"
            onClick={onToggleCharging}
            className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/10"
          >
            {battery.charging ? 'Charging · Click to Unplug' : 'On Battery · Click to Charge'}
          </button>
        </div>

        <div className="md:col-span-4 flex flex-col justify-between rounded-xl border border-white/10 bg-[#12161F] p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">System Volume</span>
            <span className="font-mono tabular-nums text-white">
              {muted ? 'Muted' : `${volume}%`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={muted ? 0 : volume}
            onChange={(e) => {
              setMuted(false);
              setVolume(Number(e.target.value));
            }}
            aria-label="System volume"
            className="my-2 w-full accent-sky-400"
          />
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/10"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            {muted ? 'Unmute Audio' : 'Mute Audio'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 15. MESSAGE (NOTCH BANNER)                                                 */
/* -------------------------------------------------------------------------- */
const THEME_OPTIONS: { id: MessageColorTheme; label: string; preview: string }[] = [
  { id: 'aurora', label: 'Aurora', preview: 'from-sky-400 to-emerald-400' },
  { id: 'ember', label: 'Ember', preview: 'from-amber-400 to-rose-400' },
  { id: 'mint', label: 'Mint', preview: 'from-emerald-300 to-teal-400' },
  { id: 'rose', label: 'Rose', preview: 'from-rose-400 to-fuchsia-400' },
  { id: 'slate', label: 'Slate', preview: 'from-slate-200 to-slate-400' },
];

const MOTION_OPTIONS: { id: MessageMotion; label: string }[] = [
  { id: 'static', label: 'Static' },
  { id: 'pulse', label: 'Gentle Pulse' },
  { id: 'marquee', label: 'Marquee' },
  { id: 'shimmer', label: 'Shimmer' },
];

export const MessageTool: React.FC<{
  banner: NotchMessageBanner;
  setBanner: React.Dispatch<React.SetStateAction<NotchMessageBanner>>;
}> = ({ banner, setBanner }) => {
  const presets = ['Back in 10, grabbing chai', 'On a call — mic live', 'Deep focus until 4 PM'];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={banner.text}
          maxLength={60}
          onChange={(e) => setBanner((prev) => ({ ...prev, text: e.target.value }))}
          placeholder="Type a short note for your notch..."
          aria-label="Notch message text"
          className="flex-1 min-w-[220px] rounded-lg border border-white/10 bg-[#151A24] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
        />
        <button
          type="button"
          onClick={() =>
            setBanner((prev) => ({ ...prev, pinnedToNotch: !prev.pinnedToNotch }))
          }
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            banner.pinnedToNotch
              ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
              : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
          }`}
        >
          {banner.pinnedToNotch ? 'Showing on Notch' : 'Show on Notch'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500">Presets:</span>
        {presets.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() =>
              setBanner((prev) => ({ ...prev, text: p, pinnedToNotch: true }))
            }
            className="rounded-md border border-white/10 bg-[#141821] px-2.5 py-1 text-slate-300 hover:border-sky-400/40"
          >
            {p}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#12161F] p-3.5 space-y-2">
          <p className="text-xs font-medium text-slate-300">Banner Colour</p>
          <div className="flex flex-wrap gap-2">
            {THEME_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setBanner((prev) => ({ ...prev, theme: t.id }))}
                className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                  banner.theme === t.id
                    ? 'border-sky-400/60 bg-white/10 text-white'
                    : 'border-white/10 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-full bg-gradient-to-r ${t.preview}`} />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#12161F] p-3.5 space-y-2">
          <p className="text-xs font-medium text-slate-300">Motion Style</p>
          <div className="flex flex-wrap gap-2">
            {MOTION_OPTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setBanner((prev) => ({ ...prev, motion: m.id }))}
                className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                  banner.motion === m.id
                    ? 'border-sky-400/60 bg-white/10 text-white'
                    : 'border-white/10 text-slate-400 hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
