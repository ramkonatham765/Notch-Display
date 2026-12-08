export type ToolCategory =
  | 'everyday'
  | 'files'
  | 'time-focus'
  | 'desktop'
  | 'specialist';

export type ToolId =
  | 'clipboard'
  | 'notes'
  | 'links'
  | 'weather'
  | 'units'
  | 'drop'
  | 'shelf'
  | 'converter'
  | 'timers'
  | 'calendar'
  | 'clock'
  | 'screentime'
  | 'home'
  | 'system'
  | 'message'
  | 'aicoding'
  | 'analytics'
  | 'revenue';

export interface ToolDefinition {
  id: ToolId;
  name: string;
  shortName: string;
  category: ToolCategory;
  tagline: string;
  description: string;
  defaultEnabled: boolean;
}

export type NotchDisplayMode = 'eye-only' | 'battery-time';

export type EyeMood = 'curious' | 'focused' | 'happy' | 'alert' | 'sleepy';

export type NotchTaskAnimation =
  | 'none'
  | 'water'
  | 'alarm'
  | 'calendar'
  | 'charging';

export interface NotchNotification {
  id: string;
  title: string;
  body: string;
  source: string;
  timestamp: number;
  severity: 'info' | 'success' | 'warning';
  read: boolean;
  actionToolId?: ToolId;
  taskAnimation?: NotchTaskAnimation;
}

export interface BatteryTelemetry {
  level: number; // 0 to 100
  charging: boolean;
  isLiveApi: boolean;
}

export type MessageColorTheme = 'aurora' | 'ember' | 'mint' | 'slate' | 'rose';
export type MessageMotion = 'static' | 'pulse' | 'marquee' | 'shimmer';

export interface NotchMessageBanner {
  text: string;
  theme: MessageColorTheme;
  motion: MessageMotion;
  pinnedToNotch: boolean;
}

export interface ClipboardItem {
  id: string;
  kind: 'text' | 'link' | 'image';
  content: string;
  title?: string;
  imageUrl?: string;
  sourceApp: string;
  copiedAt: number;
  pinned: boolean;
}

export interface NoteChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface NoteEntry {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  updatedAt: number;
  checklist: NoteChecklistItem[];
}

export interface SavedLink {
  id: string;
  label: string;
  url: string;
  category: string;
}

export type TimerMode = 'pomodoro' | 'countdown' | 'stopwatch';
export type PomodoroPhase = 'focus' | 'break';

export interface TimerState {
  mode: TimerMode;
  phase: PomodoroPhase;
  sessionIndex: number;
  totalSessions: number;
  remainingSeconds: number;
  elapsedSeconds: number;
  running: boolean;
  focusMinutes: number;
  breakMinutes: number;
  countdownMinutes: number;
  waterReminderEnabled: boolean;
  waterIntervalMinutes: number;
}

export interface CalendarEvent {
  id: string;
  title: string;
  dateISO: string; // YYYY-MM-DD
  time: string; // HH:MM
  kind: 'event' | 'reminder' | 'holiday';
}

export interface ShelfItem {
  id: string;
  shelfId: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  addedAt: number;
  previewUrl?: string;
}
