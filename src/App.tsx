import { useCallback, useEffect, useState } from 'react';
import {
  BatteryTelemetry,
  CalendarEvent,
  ClipboardItem,
  EyeMood,
  NotchDisplayMode,
  NotchMessageBanner,
  NotchNotification,
  NotchTaskAnimation,
  NoteEntry,
  SavedLink,
  ShelfItem,
  TimerState,
  ToolId,
} from './types/vayli';
import {
  SEED_CALENDAR_EVENTS,
  SEED_CLIPBOARD,
  SEED_LINKS,
  SEED_NOTES,
  SEED_NOTIFICATIONS,
  SEED_SHELF_ITEMS,
} from './data/seedData';
import {
  DEFAULT_ENABLED_TOOLS,
  deriveEyeMood,
  deriveTaskAnimation,
} from './utils/notch';
import { tickTimerState } from './utils/timers';
import { useLocalStorage } from './hooks/useLocalStorage';
import { CompactNotchBar } from './components/CompactNotchBar';
import { DesktopCanvas } from './components/DesktopCanvas';
import { ToolCollectionManager } from './components/ToolCollectionManager';
import {
  ClipboardTool,
  LinksTool,
  NotesTool,
  UnitsTool,
  WeatherTool,
} from './components/tools/EverydayTools';
import {
  ConverterTool,
  DropTool,
  ShelfTool,
} from './components/tools/FileTools';
import {
  CalendarTool,
  ClockTool,
  ScreenTimeTool,
  TimersTool,
} from './components/tools/TimeFocusTools';
import {
  HomeTool,
  MessageTool,
  SystemTool,
} from './components/tools/DesktopTools';
import {
  AiCodingTool,
  AnalyticsTool,
  RevenueTool,
} from './components/tools/SpecialistTools';

interface BatteryManagerLike extends EventTarget {
  level: number;
  charging: boolean;
}

export default function App() {
  const [displayMode, setDisplayMode] = useLocalStorage<NotchDisplayMode>(
    'vayli:displayMode',
    'eye-only'
  );
  const [expanded, setExpanded] = useState(false);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [activeTool, setActiveTool] = useLocalStorage<ToolId>('vayli:activeTool', 'home');
  const [enabledTools, setEnabledTools] = useLocalStorage<ToolId[]>(
    'vayli:enabledTools',
    DEFAULT_ENABLED_TOOLS
  );

  // Live Clock
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Battery Telemetry (uses real Navigator Battery API if available + simulated override)
  const [battery, setBattery] = useState<BatteryTelemetry>({
    level: 84,
    charging: false,
    isLiveApi: false,
  });

  useEffect(() => {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<BatteryManagerLike>;
    };
    if (!nav.getBattery) return;
    let mounted = true;
    let manager: BatteryManagerLike | null = null;
    const sync = () => {
      if (!mounted || !manager) return;
      setBattery({
        level: Math.round(manager.level * 100),
        charging: manager.charging,
        isLiveApi: true,
      });
    };
    nav
      .getBattery()
      .then((bat) => {
        if (!mounted) return;
        manager = bat;
        sync();
        bat.addEventListener('levelchange', sync);
        bat.addEventListener('chargingchange', sync);
      })
      .catch(() => {
        // Fallback to simulated battery
      });
    return () => {
      mounted = false;
      if (manager) {
        manager.removeEventListener('levelchange', sync);
        manager.removeEventListener('chargingchange', sync);
      }
    };
  }, []);

  // Notifications & Toasts
  const [notifications, setNotifications] = useState<NotchNotification[]>(SEED_NOTIFICATIONS);
  const [activeToast, setActiveToast] = useState<NotchNotification | null>(null);

  const pushNotification = useCallback(
    (
      title: string,
      body: string,
      source = 'Vayli',
      severity: NotchNotification['severity'] = 'info',
      actionToolId?: ToolId,
      taskAnimation?: NotchTaskAnimation
    ) => {
      const next: NotchNotification = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title,
        body,
        source,
        timestamp: Date.now(),
        severity,
        read: false,
        actionToolId,
        taskAnimation,
      };
      setNotifications((prev) => [next, ...prev].slice(0, 20));
      setActiveToast(next);
    },
    []
  );

  useEffect(() => {
    if (!activeToast) return;
    const duration = activeToast.taskAnimation === 'alarm' ? 9000 : 6500;
    const id = window.setTimeout(() => setActiveToast(null), duration);
    return () => window.clearTimeout(id);
  }, [activeToast]);

  // Persistent Tool Data
  const [clipboard, setClipboard] = useLocalStorage<ClipboardItem[]>(
    'vayli:clipboard',
    SEED_CLIPBOARD
  );
  const [notes, setNotes] = useLocalStorage<NoteEntry[]>('vayli:notes', SEED_NOTES);
  const [links, setLinks] = useLocalStorage<SavedLink[]>('vayli:links', SEED_LINKS);
  const [shelfItems, setShelfItems] = useLocalStorage<ShelfItem[]>(
    'vayli:shelf',
    SEED_SHELF_ITEMS
  );
  const [calendarEvents, setCalendarEvents] = useLocalStorage<CalendarEvent[]>(
    'vayli:calendar',
    SEED_CALENDAR_EVENTS
  );
  const [banner, setBanner] = useLocalStorage<NotchMessageBanner>('vayli:banner', {
    text: 'Back in 10, grabbing chai',
    theme: 'aurora',
    motion: 'shimmer',
    pinnedToNotch: false,
  });

  // Timers & Focus
  const [timer, setTimer] = useState<TimerState>({
    mode: 'pomodoro',
    phase: 'focus',
    sessionIndex: 2,
    totalSessions: 4,
    remainingSeconds: 18 * 60,
    elapsedSeconds: 0,
    running: false,
    focusMinutes: 25,
    breakMinutes: 5,
    countdownMinutes: 10,
    waterReminderEnabled: true,
    waterIntervalMinutes: 45,
  });

  useEffect(() => {
    if (!timer.running) return;
    const id = window.setInterval(() => {
      setTimer((prev) => {
        const { next, completedPhase } = tickTimerState(prev);
        if (completedPhase) {
          pushNotification(
            next.mode === 'pomodoro'
              ? `${prev.phase === 'focus' ? 'Focus' : 'Break'} complete`
              : 'Alarm ringing!',
            next.mode === 'pomodoro'
              ? `Ready for ${next.phase} (${Math.round(next.remainingSeconds / 60)}m)`
              : 'Your timer has ended.',
            'Timers & Focus',
            'warning',
            'timers',
            'alarm'
          );
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer.running, pushNotification]);

  // Analytics live count toggle
  const [showOnlineInNotch, setShowOnlineInNotch] = useState(false);
  const [onlineCount, setOnlineCount] = useState(42);
  useEffect(() => {
    if (!showOnlineInNotch) return;
    const id = window.setInterval(() => {
      setOnlineCount((c) => Math.max(18, c + Math.round((Math.random() - 0.45) * 4)));
    }, 3200);
    return () => window.clearInterval(id);
  }, [showOnlineInNotch]);

  // Eye Notch Mood & Active Task Animation
  const [manualMood, setManualMood] = useState<EyeMood | 'auto'>('auto');
  const unreadCount = notifications.filter((n) => !n.read).length;
  const effectiveEyeMood = deriveEyeMood({
    unreadNotifications: unreadCount,
    timerRunning: timer.running,
    charging: battery.charging,
    manualMood,
  });
  const activeTaskAnimation = deriveTaskAnimation(activeToast);

  const cycleEyeMood = () => {
    const order: (EyeMood | 'auto')[] = [
      'auto',
      'curious',
      'focused',
      'happy',
      'alert',
      'sleepy',
    ];
    const nextIdx = (order.indexOf(manualMood) + 1) % order.length;
    setManualMood(order[nextIdx]);
  };

  // Keyboard shortcut Alt+V to toggle notch
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        setExpanded((prev) => {
          const next = !prev;
          setPinnedOpen(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const toggleToolEnabled = (id: ToolId) => {
    setEnabledTools((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        const next = prev.filter((t) => t !== id);
        if (activeTool === id) setActiveTool(next[0]);
        return next;
      }
      return [...prev, id];
    });
  };

  const openToolInNotch = (id: ToolId) => {
    if (!enabledTools.includes(id)) {
      setEnabledTools((prev) => [...prev, id]);
    }
    setActiveTool(id);
    setShowSwitcher(false);
    setExpanded(true);
    setPinnedOpen(true);
  };

  const latestClipLink = clipboard.find((c) => c.kind === 'link')?.content;

  const renderActiveTool = () => {
    if (showSwitcher) {
      return (
        <ToolCollectionManager
          enabledTools={enabledTools}
          onToggleTool={toggleToolEnabled}
          onOpenTool={openToolInNotch}
          activeTool={activeTool}
          compact
        />
      );
    }

    switch (activeTool) {
      case 'clipboard':
        return (
          <ClipboardTool
            items={clipboard}
            setItems={setClipboard}
            onNotify={(t, b) => pushNotification(t, b, 'Clipboard History', 'info', 'clipboard')}
          />
        );
      case 'notes':
        return <NotesTool notes={notes} setNotes={setNotes} />;
      case 'links':
        return (
          <LinksTool
            links={links}
            setLinks={setLinks}
            latestClipboardLink={latestClipLink}
            onNotify={(t, b) => pushNotification(t, b, 'Links', 'info', 'links')}
          />
        );
      case 'weather':
        return <WeatherTool />;
      case 'units':
        return <UnitsTool />;
      case 'drop':
        return (
          <DropTool
            onNotify={(t, b) => pushNotification(t, b, 'Vayli Drop', 'success', 'drop')}
          />
        );
      case 'shelf':
        return (
          <ShelfTool
            items={shelfItems}
            setItems={setShelfItems}
            onNotify={(t, b) => pushNotification(t, b, 'File Shelf', 'info', 'shelf')}
          />
        );
      case 'converter':
        return (
          <ConverterTool
            onNotify={(t, b) =>
              pushNotification(t, b, 'File Converter', 'success', 'converter')
            }
          />
        );
      case 'timers':
        return (
          <TimersTool
            timer={timer}
            setTimer={setTimer}
            onNotify={(t, b, anim) =>
              pushNotification(
                t,
                b,
                'Timers & Focus',
                anim === 'alarm' ? 'warning' : 'info',
                'timers',
                anim
              )
            }
          />
        );
      case 'calendar':
        return (
          <CalendarTool
            events={calendarEvents}
            setEvents={setCalendarEvents}
            onNotify={(t, b) =>
              pushNotification(t, b, 'Calendar', 'info', 'calendar', 'calendar')
            }
          />
        );
      case 'clock':
        return <ClockTool />;
      case 'screentime':
        return (
          <ScreenTimeTool
            onNotify={(t, b) =>
              pushNotification(t, b, 'Screen Time', 'warning', 'screentime')
            }
          />
        );
      case 'home':
        return (
          <HomeTool
            timer={timer}
            setTimer={setTimer}
            clipboard={clipboard}
            notes={notes}
            battery={battery}
            onOpenTool={openToolInNotch}
          />
        );
      case 'system':
        return (
          <SystemTool
            battery={battery}
            onToggleCharging={() =>
              setBattery((b) => ({ ...b, charging: !b.charging, isLiveApi: false }))
            }
            onAdjustBattery={(level) =>
              setBattery((b) => ({ ...b, level, isLiveApi: false }))
            }
          />
        );
      case 'message':
        return <MessageTool banner={banner} setBanner={setBanner} />;
      case 'aicoding':
        return <AiCodingTool />;
      case 'analytics':
        return (
          <AnalyticsTool
            showOnlineInNotch={showOnlineInNotch}
            setShowOnlineInNotch={setShowOnlineInNotch}
            onlineCount={onlineCount}
          />
        );
      case 'revenue':
        return <RevenueTool />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100">
      <CompactNotchBar
        displayMode={displayMode}
        setDisplayMode={setDisplayMode}
        expanded={expanded}
        setExpanded={setExpanded}
        pinnedOpen={pinnedOpen}
        setPinnedOpen={setPinnedOpen}
        showSwitcher={showSwitcher}
        setShowSwitcher={setShowSwitcher}
        eyeMood={effectiveEyeMood}
        taskAnimation={activeTaskAnimation}
        onCycleEyeMood={cycleEyeMood}
        now={now}
        battery={battery}
        notifications={notifications}
        activeToast={activeToast}
        onDismissToast={() => setActiveToast(null)}
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        onClearNotifications={() => setNotifications([])}
        enabledTools={enabledTools}
        activeTool={activeTool}
        onSelectTool={(id) => {
          setActiveTool(id);
          setShowSwitcher(false);
        }}
        timer={timer}
        banner={banner}
        showOnlineInNotch={showOnlineInNotch}
        onlineCount={onlineCount}
      >
        {renderActiveTool()}
      </CompactNotchBar>

      <DesktopCanvas
        displayMode={displayMode}
        setDisplayMode={setDisplayMode}
        enabledTools={enabledTools}
        activeTool={activeTool}
        onToggleTool={toggleToolEnabled}
        onOpenTool={openToolInNotch}
        onOpenNotch={() => {
          setExpanded(true);
          setPinnedOpen(true);
        }}
        manualMood={manualMood}
        setManualMood={setManualMood}
        battery={battery}
        onToggleCharging={() =>
          setBattery((b) => {
            const nextCharging = !b.charging;
            pushNotification(
              nextCharging ? 'Charger connected' : 'Running on battery',
              `Battery at ${Math.round(b.level)}%`,
              'System',
              nextCharging ? 'success' : 'info',
              'system',
              nextCharging ? 'charging' : 'none'
            );
            return { ...b, charging: nextCharging, isLiveApi: false };
          })
        }
        onTriggerNotification={(t, b, s, sev, toolId, anim) =>
          pushNotification(t, b, s, sev, toolId, anim)
        }
        now={now}
        unreadCount={unreadCount}
      />
    </div>
  );
}
