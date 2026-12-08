import React, { useState } from 'react';
import {
  Activity,
  AlarmClock,
  BarChart3,
  BatteryCharging,
  Bell,
  Calendar,
  ChevronDown,
  ClipboardList,
  Clock,
  CloudSun,
  Code2,
  DollarSign,
  Eye,
  FolderOpen,
  Home,
  Link2,
  MessageSquare,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  Ruler,
  Smartphone,
  StickyNote,
  Timer,
  X,
} from 'lucide-react';
import {
  BatteryTelemetry,
  EyeMood,
  NotchDisplayMode,
  NotchMessageBanner,
  NotchNotification,
  NotchTaskAnimation,
  TimerState,
  ToolId,
} from '../types/vayli';
import { VAYLI_TOOLS } from '../utils/notch';
import { formatCompactMinutes } from '../utils/timers';
import { EyeNotch } from './EyeNotch';

interface CompactNotchBarProps {
  displayMode: NotchDisplayMode;
  setDisplayMode: (mode: NotchDisplayMode) => void;
  expanded: boolean;
  setExpanded: (v: boolean) => void;
  pinnedOpen: boolean;
  setPinnedOpen: (v: boolean) => void;
  showSwitcher: boolean;
  setShowSwitcher: (v: boolean) => void;
  eyeMood: EyeMood;
  taskAnimation: NotchTaskAnimation;
  onCycleEyeMood: () => void;
  now: Date;
  battery: BatteryTelemetry;
  notifications: NotchNotification[];
  activeToast: NotchNotification | null;
  onDismissToast: () => void;
  onMarkAllRead: () => void;
  onClearNotifications: () => void;
  enabledTools: ToolId[];
  activeTool: ToolId;
  onSelectTool: (id: ToolId) => void;
  timer: TimerState;
  banner: NotchMessageBanner;
  showOnlineInNotch: boolean;
  onlineCount: number;
  children: React.ReactNode;
}

const BANNER_GRADIENT: Record<NotchMessageBanner['theme'], string> = {
  aurora: 'from-sky-400 via-teal-300 to-emerald-400',
  ember: 'from-amber-300 via-orange-400 to-rose-400',
  mint: 'from-emerald-300 to-teal-300',
  rose: 'from-rose-300 to-fuchsia-300',
  slate: 'from-slate-100 to-slate-300',
};

const TOOL_ICONS: Record<ToolId, React.ComponentType<{ className?: string }>> = {
  home: Home,
  system: Activity,
  clipboard: ClipboardList,
  notes: StickyNote,
  timers: Timer,
  shelf: FolderOpen,
  drop: Smartphone,
  converter: RefreshCw,
  weather: CloudSun,
  clock: Clock,
  units: Ruler,
  links: Link2,
  calendar: Calendar,
  screentime: BarChart3,
  message: MessageSquare,
  aicoding: Code2,
  analytics: BarChart3,
  revenue: DollarSign,
};

export const CompactNotchBar: React.FC<CompactNotchBarProps> = ({
  displayMode,
  setDisplayMode,
  expanded,
  setExpanded,
  pinnedOpen,
  setPinnedOpen,
  showSwitcher,
  setShowSwitcher,
  eyeMood,
  taskAnimation,
  onCycleEyeMood,
  now,
  battery,
  notifications,
  activeToast,
  onDismissToast,
  onMarkAllRead,
  onClearNotifications,
  enabledTools,
  activeTool,
  onSelectTool,
  timer,
  banner,
  showOnlineInNotch,
  onlineCount,
  children,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const dateHeader = now.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
  const batteryPct = Math.max(0, Math.min(100, Math.round(battery.level)));

  const visibleTabs = VAYLI_TOOLS.filter((t) => enabledTools.includes(t.id));
  const activeToolDef =
    VAYLI_TOOLS.find((t) => t.id === activeTool) ?? VAYLI_TOOLS[0];

  const handleMouseLeave = () => {
    if (!pinnedOpen) {
      setExpanded(false);
      setNotifOpen(false);
    }
  };

  const hasTaskActivity =
    taskAnimation !== 'none' ||
    Boolean(activeToast) ||
    (banner.pinnedToNotch && banner.text.trim().length > 0) ||
    timer.running ||
    showOnlineInNotch;

  return (
    <>
      {expanded && (
        <div
          aria-hidden="true"
          onClick={() => {
            setPinnedOpen(false);
            setExpanded(false);
            setNotifOpen(false);
          }}
          className="fixed inset-0 z-40 bg-black/55 backdrop-blur-[2px] transition-opacity"
        />
      )}

      <div
        className="fixed top-0 left-1/2 z-50 -translate-x-1/2 flex flex-col items-center"
        onMouseLeave={handleMouseLeave}
      >
        {/* Hardware Notch Shell */}
        <div
          data-testid="pc-notch-window"
          data-expanded={expanded ? 'true' : 'false'}
          data-display-mode={displayMode}
          className={`relative border-x border-b border-white/[0.1] bg-[#000000] shadow-[0_20px_50px_rgba(0,0,0,0.85)] transition-all duration-200 ${
            expanded
              ? 'w-[min(860px,calc(100vw-16px))] rounded-b-[26px]'
              : displayMode === 'eye-only' && !hasTaskActivity
              ? 'w-auto rounded-b-[20px]'
              : 'w-auto max-w-[calc(100vw-16px)] rounded-b-[20px]'
          }`}
        >
          {/* COMPACT MODE BAR */}
          {!expanded && (
            <div
              onMouseEnter={() => setExpanded(true)}
              onClick={() => {
                setExpanded(true);
                setPinnedOpen(true);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setExpanded(true);
                  setPinnedOpen(true);
                }
              }}
              aria-label={
                displayMode === 'eye-only'
                  ? 'Eye Notch — click or hover to expand'
                  : 'Battery and Time Notch — click or hover to expand'
              }
              className="flex h-10 cursor-pointer items-center justify-center gap-3 px-4 select-none"
            >
              {displayMode === 'eye-only' ? (
                <>
                  <EyeNotch
                    mood={eyeMood}
                    taskAnimation={taskAnimation}
                    onCycleMood={onCycleEyeMood}
                  />

                  {/* Task-related activity readout beside the animated eyes */}
                  {activeToast && (
                    <div className="flex items-center gap-2 pr-1">
                      <span
                        data-testid="notch-task-label"
                        className={`text-xs font-medium whitespace-nowrap ${
                          taskAnimation === 'water'
                            ? 'text-sky-300'
                            : taskAnimation === 'alarm'
                            ? 'text-amber-300'
                            : 'text-slate-200'
                        }`}
                      >
                        {activeToast.title}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDismissToast();
                        }}
                        aria-label="Dismiss notification"
                        className="rounded-full p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {!activeToast && banner.pinnedToNotch && banner.text.trim() && (
                    <span
                      data-testid="notch-message-banner"
                      className={`max-w-[180px] truncate bg-gradient-to-r ${
                        BANNER_GRADIENT[banner.theme]
                      } bg-clip-text text-xs font-semibold text-transparent ${
                        banner.motion === 'pulse'
                          ? 'animate-pulse'
                          : banner.motion === 'marquee'
                          ? 'animate-notch-marquee'
                          : banner.motion === 'shimmer'
                          ? 'animate-notch-shimmer'
                          : ''
                      }`}
                    >
                      {banner.text}
                    </span>
                  )}

                  {!activeToast && timer.running && (
                    <span
                      data-testid="notch-live-timer"
                      className="font-mono text-xs font-medium tabular-nums text-sky-300 whitespace-nowrap"
                    >
                      {formatCompactMinutes(timer.remainingSeconds)}
                    </span>
                  )}

                  {!activeToast && !timer.running && showOnlineInNotch && (
                    <span className="font-mono text-xs tabular-nums text-emerald-300 whitespace-nowrap">
                      {onlineCount} online
                    </span>
                  )}
                </>
              ) : (
                /* BATTERY + TIME ONLY NOTCH */
                <div className="flex items-center gap-3.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpanded(true);
                      setPinnedOpen(true);
                      setNotifOpen(true);
                      onMarkAllRead();
                    }}
                    aria-label={`Notifications, ${unreadCount} unread`}
                    data-testid="notch-notifications-btn"
                    className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-xs ${
                      unreadCount > 0 ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    <Bell className="h-3.5 w-3.5" />
                    <span className="font-mono text-[11px] tabular-nums">
                      {unreadCount > 0 ? unreadCount : notifications.length}
                    </span>
                  </button>

                  {activeToast && taskAnimation !== 'none' && (
                    <span
                      data-testid="notch-task-label"
                      className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap ${
                        taskAnimation === 'water'
                          ? 'text-sky-300'
                          : taskAnimation === 'alarm'
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      {taskAnimation === 'alarm' && (
                        <AlarmClock className="h-3.5 w-3.5 animate-alarm-ring" />
                      )}
                      {activeToast.title}
                    </span>
                  )}

                  {!activeToast && banner.pinnedToNotch && banner.text.trim() && (
                    <span
                      data-testid="notch-message-banner"
                      className={`max-w-[160px] truncate bg-gradient-to-r ${
                        BANNER_GRADIENT[banner.theme]
                      } bg-clip-text text-xs font-semibold text-transparent`}
                    >
                      {banner.text}
                    </span>
                  )}

                  {!activeToast && timer.running && (
                    <span
                      data-testid="notch-live-timer"
                      className="font-mono text-xs tabular-nums text-sky-300"
                    >
                      {formatCompactMinutes(timer.remainingSeconds)}
                    </span>
                  )}

                  <span
                    data-testid="notch-clock"
                    className="font-mono text-xs font-semibold tabular-nums text-white"
                  >
                    {timeString}
                  </span>

                  <span
                    data-testid="notch-battery"
                    aria-label={`Battery ${batteryPct} percent`}
                    className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-slate-200"
                  >
                    {battery.charging ? (
                      <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <span className="relative inline-flex h-2.5 w-4.5 items-center rounded-[3px] border border-emerald-400/70 p-[1px]">
                        <span
                          className={`block h-full rounded-[1px] ${
                            batteryPct <= 20
                              ? 'bg-rose-400'
                              : batteryPct <= 45
                              ? 'bg-amber-400'
                              : 'bg-emerald-400'
                          }`}
                          style={{ width: `${batteryPct}%` }}
                        />
                      </span>
                    )}
                    <span>{batteryPct}%</span>
                  </span>

                  <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                </div>
              )}
            </div>
          )}

          {/* EXPANDED NOTCH WINDOW (Vayli Style matching screenshot) */}
          {expanded && (
            <div className="px-4 pb-4 pt-3">
              {/* Top Expanded Header */}
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <EyeNotch
                    mood={eyeMood}
                    taskAnimation={taskAnimation}
                    size="mini"
                  />
                  <span className="text-sm font-semibold text-white truncate">
                    {showSwitcher ? 'All 18 Tools' : activeToolDef.name}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    |
                  </span>
                  <span className="hidden sm:inline text-xs text-slate-400 whitespace-nowrap">
                    {dateHeader}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {/* Compact Notch Mode Segmented Control */}
                  <div
                    role="group"
                    aria-label="Compact notch display mode"
                    className="flex items-center rounded-lg border border-white/10 bg-[#121216] p-0.5 text-[11px]"
                  >
                    <button
                      type="button"
                      onClick={() => setDisplayMode('eye-only')}
                      data-testid="mode-eye-only"
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors whitespace-nowrap ${
                        displayMode === 'eye-only'
                          ? 'bg-white text-black font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Eye className="h-3 w-3" />
                      Eye Only
                    </button>
                    <button
                      type="button"
                      onClick={() => setDisplayMode('battery-time')}
                      data-testid="mode-battery-time"
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors whitespace-nowrap ${
                        displayMode === 'battery-time'
                          ? 'bg-white text-black font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      Battery + Time
                    </button>
                  </div>

                  {/* Battery Indicator */}
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTool('system');
                      setShowSwitcher(false);
                    }}
                    data-testid="notch-battery"
                    aria-label={`Battery ${batteryPct} percent`}
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-xs tabular-nums text-slate-200 hover:bg-white/10"
                  >
                    <span>{batteryPct}%</span>
                    <span className="inline-flex h-2.5 w-4 items-center rounded-[2px] bg-emerald-500/20 border border-emerald-400 p-[1px]">
                      <span
                        className="block h-full rounded-[1px] bg-emerald-400"
                        style={{ width: `${batteryPct}%` }}
                      />
                    </span>
                  </button>

                  {/* Notifications */}
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen((o) => !o);
                      onMarkAllRead();
                    }}
                    aria-label={`Notifications, ${unreadCount} unread`}
                    data-testid="notch-notifications-btn"
                    className={`relative rounded-lg p-1.5 transition-colors ${
                      unreadCount > 0
                        ? 'text-amber-300 bg-amber-500/15'
                        : 'text-slate-400 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400 text-[9px] font-bold text-black">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {/* Pin */}
                  <button
                    type="button"
                    onClick={() => setPinnedOpen(!pinnedOpen)}
                    aria-label={pinnedOpen ? 'Unpin notch window' : 'Pin notch window open'}
                    title={pinnedOpen ? 'Unpin' : 'Pin open'}
                    className={`rounded-lg p-1.5 transition-colors ${
                      pinnedOpen
                        ? 'text-sky-300 bg-sky-500/15'
                        : 'text-slate-400 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {pinnedOpen ? (
                      <Pin className="h-4 w-4" />
                    ) : (
                      <PinOff className="h-4 w-4" />
                    )}
                  </button>

                  {/* Close */}
                  <button
                    type="button"
                    onClick={() => {
                      setPinnedOpen(false);
                      setExpanded(false);
                      setNotifOpen(false);
                    }}
                    aria-label="Collapse notch panel"
                    data-testid="notch-toggle-btn"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Notification Drawer (when bell clicked) */}
              {notifOpen && (
                <div className="mb-3 rounded-xl border border-white/10 bg-[#111114] p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">
                      Notifications ({notifications.length})
                    </span>
                    <div className="flex items-center gap-3 text-xs">
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={onClearNotifications}
                          className="text-slate-400 hover:text-slate-200"
                        >
                          Clear all
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-sky-300 hover:underline"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500">All caught up.</p>
                  ) : (
                    <div className="max-h-36 space-y-1.5 overflow-y-auto notch-scroll">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-[#09090B] px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-slate-100">{n.title}</p>
                            <p className="truncate text-slate-400">
                              {n.source} · {n.body}
                            </p>
                          </div>
                          {n.actionToolId && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectTool(n.actionToolId!);
                                setShowSwitcher(false);
                                setNotifOpen(false);
                              }}
                              className="text-sky-300 hover:underline shrink-0"
                            >
                              Open
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tool Viewport */}
              <div className="max-h-[56vh] overflow-y-auto pr-1 notch-scroll">
                {children}
              </div>

              {/* Signature Vayli Bottom Icon Pill Dock */}
              <div className="mt-4 flex justify-center">
                <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/[0.08] bg-[#121215] px-2 py-1.5 notch-scroll">
                  {visibleTabs.map((tool) => {
                    const Icon = TOOL_ICONS[tool.id];
                    const isActive = !showSwitcher && activeTool === tool.id;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => {
                          setShowSwitcher(false);
                          onSelectTool(tool.id);
                        }}
                        title={tool.name}
                        aria-label={tool.name}
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                          isActive
                            ? 'bg-white text-black shadow-sm'
                            : 'text-slate-400 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </button>
                    );
                  })}

                  <span
                    className="mx-1 h-4 w-px bg-white/15 shrink-0"
                    aria-hidden="true"
                  />

                  <button
                    type="button"
                    onClick={() => setShowSwitcher(!showSwitcher)}
                    title="Manage 18 Tools"
                    aria-label="18 Tools"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                      showSwitcher
                        ? 'bg-white text-black'
                        : 'text-slate-400 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Expanded Toast Card underneath compact notch when an active notification arrives */}
        {activeToast && !expanded && (
          <div
            role="status"
            data-testid="notch-toast"
            className="mt-2 flex w-[min(420px,calc(100vw-24px))] items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#09090C]/95 px-4 py-2.5 shadow-2xl backdrop-blur-xl"
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">
                {activeToast.title}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {activeToast.source} · {activeToast.body}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {activeToast.actionToolId && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectTool(activeToast.actionToolId!);
                    setExpanded(true);
                    setPinnedOpen(true);
                    onDismissToast();
                  }}
                  className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/20"
                >
                  Open
                </button>
              )}
              <button
                type="button"
                onClick={onDismissToast}
                aria-label="Dismiss notification toast"
                className="rounded p-1 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
