import {
  BatteryTelemetry,
  EyeMood,
  NotchNotification,
  NotchTaskAnimation,
  ToolDefinition,
  ToolId,
} from '../types/vayli';

export const VAYLI_TOOLS: ToolDefinition[] = [
  // Everyday (5)
  {
    id: 'clipboard',
    name: 'Clipboard History',
    shortName: 'Clipboard',
    category: 'everyday',
    tagline: 'Find the thing you copied earlier.',
    description: 'Searchable list of text, links, and screenshots with pinning and password manager protection.',
    defaultEnabled: true,
  },
  {
    id: 'notes',
    name: 'Notes',
    shortName: 'Notes',
    category: 'everyday',
    tagline: 'Write it down before it’s gone.',
    description: 'Quick notes and checklists that live in the notch and save as you type.',
    defaultEnabled: true,
  },
  {
    id: 'links',
    name: 'Links',
    shortName: 'Links',
    category: 'everyday',
    tagline: 'The sites you open every day.',
    description: 'Everyday bookmarks and direct search across Google, YouTube, GitHub, and Stack Overflow.',
    defaultEnabled: true,
  },
  {
    id: 'weather',
    name: 'Weather',
    shortName: 'Weather',
    category: 'everyday',
    tagline: 'Check the sky without a browser tab.',
    description: 'Current conditions, hourly chart, 5-day forecast, humidity, wind, UV, and °C/°F toggle.',
    defaultEnabled: true,
  },
  {
    id: 'units',
    name: 'Units',
    shortName: 'Units',
    category: 'everyday',
    tagline: 'Dollars to rupees, feet to centimetres.',
    description: 'Eight conversion categories with instant swap and saved recent conversions.',
    defaultEnabled: true,
  },
  // Files (3)
  {
    id: 'drop',
    name: 'Vayli Drop',
    shortName: 'Drop',
    category: 'files',
    tagline: 'Phone and PC in one scan.',
    description: 'Local-network QR transfer with optional PIN protection and zero cloud uploads.',
    defaultEnabled: true,
  },
  {
    id: 'shelf',
    name: 'File Shelf',
    shortName: 'Shelf',
    category: 'files',
    tagline: 'A place for the next file.',
    description: 'Park files across multiple shelves and copy or move them out when needed.',
    defaultEnabled: true,
  },
  {
    id: 'converter',
    name: 'File Converter',
    shortName: 'Converter',
    category: 'files',
    tagline: 'Resize photos without uploading them.',
    description: 'Convert images to JPG, PNG, PDF, or ICO locally and estimate space saved.',
    defaultEnabled: true,
  },
  // Time and focus (4)
  {
    id: 'timers',
    name: 'Timers & Focus',
    shortName: 'Timers',
    category: 'time-focus',
    tagline: 'Start a timer. Stay with the task.',
    description: 'Pomodoro sessions, countdown, stopwatch, live notch minutes, and water reminders.',
    defaultEnabled: true,
  },
  {
    id: 'calendar',
    name: 'Calendar',
    shortName: 'Calendar',
    category: 'time-focus',
    tagline: 'What’s next, at a glance.',
    description: 'Upcoming events, reminders, built-in holidays, and calendar link subscriptions.',
    defaultEnabled: true,
  },
  {
    id: 'clock',
    name: 'Clock',
    shortName: 'Clock',
    category: 'time-focus',
    tagline: 'Know the time where your people are.',
    description: 'Local time alongside world clocks for New York, London, Tokyo, and India.',
    defaultEnabled: true,
  },
  {
    id: 'screentime',
    name: 'Screen Time',
    shortName: 'Screen Time',
    category: 'time-focus',
    tagline: 'See where the day went.',
    description: 'Per-app daily totals, 7-day history, and optional daily limit nudges.',
    defaultEnabled: true,
  },
  // Desktop (3)
  {
    id: 'home',
    name: 'Home',
    shortName: 'Home',
    category: 'desktop',
    tagline: 'Your day on one small panel.',
    description: 'Screen time, CPU/RAM/disk rings, weather, focus timer, clipboard, and playback.',
    defaultEnabled: true,
  },
  {
    id: 'system',
    name: 'System',
    shortName: 'System',
    category: 'desktop',
    tagline: 'Why is the fan so loud?',
    description: '60-second CPU, memory, and disk history with Wi-Fi speeds, battery, and volume.',
    defaultEnabled: true,
  },
  {
    id: 'message',
    name: 'Message',
    shortName: 'Message',
    category: 'desktop',
    tagline: 'Put a note on your notch.',
    description: 'Pin status notes like "Back in 10, grabbing chai" across the top notch with colour and motion.',
    defaultEnabled: true,
  },
  // Specialist (3)
  {
    id: 'aicoding',
    name: 'AI Coding',
    shortName: 'AI Coding',
    category: 'specialist',
    tagline: 'What your coding sessions really used.',
    description: 'Reads local Claude Code and Codex session metrics: tokens, streak, and API estimate.',
    defaultEnabled: true,
  },
  {
    id: 'analytics',
    name: 'Analytics',
    shortName: 'Analytics',
    category: 'specialist',
    tagline: 'Your site’s visitors, beside your work.',
    description: 'Plausible / DataFast metrics with live visitors toggle right in the notch.',
    defaultEnabled: true,
  },
  {
    id: 'revenue',
    name: 'Revenue',
    shortName: 'Revenue',
    category: 'specialist',
    tagline: 'Your sales, between tasks.',
    description: 'Stripe and Gumroad today’s sales, net revenue after fees, and live balance.',
    defaultEnabled: true,
  },
];

export const DEFAULT_ENABLED_TOOLS: ToolId[] = VAYLI_TOOLS.filter(
  (t) => t.defaultEnabled
).map((t) => t.id);

export function computeEyeGaze(
  cursorX: number,
  cursorY: number,
  anchorX: number,
  anchorY: number,
  maxOffset = 4.5
): { dx: number; dy: number } {
  const vx = cursorX - anchorX;
  const vy = cursorY - anchorY;
  const dist = Math.hypot(vx, vy);
  if (dist < 1) return { dx: 0, dy: 0 };
  const clamped = Math.min(1, dist / 260);
  return {
    dx: Number(((vx / dist) * maxOffset * clamped).toFixed(2)),
    dy: Number(((vy / dist) * maxOffset * clamped).toFixed(2)),
  };
}

export function deriveEyeMood(params: {
  unreadNotifications: number;
  timerRunning: boolean;
  charging: boolean;
  manualMood: EyeMood | 'auto';
}): EyeMood {
  if (params.manualMood !== 'auto') return params.manualMood;
  if (params.unreadNotifications > 0) return 'alert';
  if (params.timerRunning) return 'focused';
  if (params.charging) return 'happy';
  return 'curious';
}

export function deriveTaskAnimation(
  toast: NotchNotification | null
): NotchTaskAnimation {
  if (!toast) return 'none';
  if (toast.taskAnimation) return toast.taskAnimation;
  const text = `${toast.title} ${toast.body} ${toast.source}`.toLowerCase();
  if (text.includes('water') || text.includes('hydrat') || text.includes('drink')) {
    return 'water';
  }
  if (text.includes('alarm') || text.includes('complete') || text.includes('finished')) {
    return 'alarm';
  }
  if (text.includes('calendar') || text.includes('review') || text.includes('meeting')) {
    return 'calendar';
  }
  if (text.includes('charg')) {
    return 'charging';
  }
  return 'none';
}

export function formatBatteryStatus(battery: BatteryTelemetry): string {
  const pct = Math.max(0, Math.min(100, Math.round(battery.level)));
  return battery.charging ? `${pct}% Charging` : `${pct}%`;
}

export function estimateConvertedBytes(
  originalBytes: number,
  targetFormat: 'jpg' | 'png' | 'pdf' | 'ico',
  quality: number
): number {
  const q = Math.max(0.1, Math.min(1, quality / 100));
  if (targetFormat === 'jpg') {
    return Math.max(4096, Math.round(originalBytes * (0.18 + q * 0.42)));
  }
  if (targetFormat === 'png') {
    return Math.max(8192, Math.round(originalBytes * 0.88));
  }
  if (targetFormat === 'pdf') {
    return Math.max(12288, Math.round(originalBytes * (0.35 + q * 0.45)));
  }
  return Math.max(2048, Math.min(32768, Math.round(originalBytes * 0.08)));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
