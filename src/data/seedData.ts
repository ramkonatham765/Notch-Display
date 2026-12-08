import {
  CalendarEvent,
  ClipboardItem,
  NoteEntry,
  NotchNotification,
  SavedLink,
  ShelfItem,
} from '../types/vayli';

export const WALLPAPER_URL =
  '/src/assets/images/windows_desktop_wallpaper_1796705599298.jpg';
export const SAMPLE_PHOTO_URL =
  '/src/assets/images/sample_studio_photo_1796705599578.jpg';

const now = Date.now();

export const SEED_CLIPBOARD: ClipboardItem[] = [
  {
    id: 'clip-1',
    kind: 'text',
    title: 'Studio Hours',
    content: 'Studio hours: Mon–Fri, 9:30 AM – 6:30 PM IST · Support: hello@vayli.app',
    sourceApp: 'Notes',
    copiedAt: now - 1000 * 60 * 140,
    pinned: true,
  },
  {
    id: 'clip-2',
    kind: 'image',
    title: 'Workspace Desk Reference.jpg',
    content: 'Screenshot · 1200 × 900 · Studio Setup',
    imageUrl: SAMPLE_PHOTO_URL,
    sourceApp: 'Snipping Tool',
    copiedAt: now - 1000 * 60 * 12,
    pinned: false,
  },
  {
    id: 'clip-3',
    kind: 'link',
    title: 'Release Checklist PR',
    content: 'https://github.com/vayli-desktop/notch-ui/pull/184',
    sourceApp: 'Microsoft Edge',
    copiedAt: now - 1000 * 60 * 28,
    pinned: false,
  },
  {
    id: 'clip-4',
    kind: 'text',
    title: 'Courier Tracking',
    content: 'BD-8841-9920-IN (Bluedart Express — Arriving tomorrow)',
    sourceApp: 'Mail',
    copiedAt: now - 1000 * 60 * 65,
    pinned: false,
  },
];

export const SEED_NOTES: NoteEntry[] = [
  {
    id: 'note-1',
    title: 'Launch Checklist',
    body: 'Final pass before Windows Store submission.',
    pinned: true,
    updatedAt: now - 1000 * 60 * 18,
    checklist: [
      { id: 'chk-1', text: 'Verify eye notch hover delay on 144Hz monitor', done: true },
      { id: 'chk-2', text: 'Test local QR drop transfer over 5GHz Wi-Fi', done: true },
      { id: 'chk-3', text: 'Export signed MSIX installer package', done: false },
      { id: 'chk-4', text: 'Publish release notes & demo video', done: false },
    ],
  },
  {
    id: 'note-2',
    title: 'Design Review Feedback',
    body: 'Keep compact notch width balanced around 360px when idle. Ensure battery percentage and clock use tabular numerals so seconds never jitter.',
    pinned: false,
    updatedAt: now - 1000 * 60 * 95,
    checklist: [],
  },
  {
    id: 'note-3',
    title: 'Chai & Desk Errands',
    body: 'Pick up oat milk, Type-C braided cable, and clean microfiber cloth.',
    pinned: false,
    updatedAt: now - 1000 * 60 * 240,
    checklist: [],
  },
];

export const SEED_LINKS: SavedLink[] = [
  { id: 'lnk-1', label: 'Linear', url: 'https://linear.app', category: 'Work' },
  { id: 'lnk-2', label: 'GitHub', url: 'https://github.com', category: 'Code' },
  { id: 'lnk-3', label: 'Figma', url: 'https://figma.com', category: 'Design' },
  { id: 'lnk-4', label: 'Plausible', url: 'https://plausible.io', category: 'Metrics' },
  { id: 'lnk-5', label: 'Stripe', url: 'https://dashboard.stripe.com', category: 'Finance' },
  { id: 'lnk-6', label: 'Calendar', url: 'https://calendar.google.com', category: 'Schedule' },
];

export interface CityWeatherData {
  city: string;
  region: string;
  tempC: number;
  condition: string;
  humidity: number;
  windKmh: number;
  uv: number;
  hourlyC: { hour: string; tempC: number }[];
  forecast: { day: string; condition: string; lowC: number; highC: number }[];
}

export const WEATHER_CITIES: CityWeatherData[] = [
  {
    city: 'San Francisco',
    region: 'CA, US',
    tempC: 18,
    condition: 'Sunny & Clear',
    humidity: 58,
    windKmh: 16,
    uv: 6,
    hourlyC: [
      { hour: '9a', tempC: 14 },
      { hour: '12p', tempC: 17 },
      { hour: '3p', tempC: 18 },
      { hour: '6p', tempC: 16 },
      { hour: '9p', tempC: 13 },
      { hour: '12a', tempC: 12 },
    ],
    forecast: [
      { day: 'Today', condition: 'Sunny', lowC: 12, highC: 18 },
      { day: 'Tue', condition: 'Partly Cloudy', lowC: 11, highC: 17 },
      { day: 'Wed', condition: 'Coastal Breeze', lowC: 12, highC: 16 },
      { day: 'Thu', condition: 'Sunny', lowC: 13, highC: 20 },
      { day: 'Fri', condition: 'Clear', lowC: 13, highC: 21 },
    ],
  },
  {
    city: 'Bengaluru',
    region: 'KA, IN',
    tempC: 24,
    condition: 'Pleasant Breeze',
    humidity: 62,
    windKmh: 12,
    uv: 7,
    hourlyC: [
      { hour: '9a', tempC: 21 },
      { hour: '12p', tempC: 25 },
      { hour: '3p', tempC: 26 },
      { hour: '6p', tempC: 23 },
      { hour: '9p', tempC: 20 },
      { hour: '12a', tempC: 19 },
    ],
    forecast: [
      { day: 'Today', condition: 'Breezy', lowC: 18, highC: 26 },
      { day: 'Tue', condition: 'Light Rain', lowC: 18, highC: 24 },
      { day: 'Wed', condition: 'Cloudy', lowC: 19, highC: 25 },
      { day: 'Thu', condition: 'Sunny', lowC: 18, highC: 27 },
      { day: 'Fri', condition: 'Clear', lowC: 17, highC: 26 },
    ],
  },
  {
    city: 'New York',
    region: 'NY, US',
    tempC: 9,
    condition: 'Crisp & Clear',
    humidity: 44,
    windKmh: 19,
    uv: 3,
    hourlyC: [
      { hour: '9a', tempC: 6 },
      { hour: '12p', tempC: 8 },
      { hour: '3p', tempC: 10 },
      { hour: '6p', tempC: 8 },
      { hour: '9p', tempC: 5 },
      { hour: '12a', tempC: 4 },
    ],
    forecast: [
      { day: 'Today', condition: 'Clear', lowC: 4, highC: 10 },
      { day: 'Tue', condition: 'Sunny', lowC: 5, highC: 11 },
      { day: 'Wed', condition: 'Overcast', lowC: 3, highC: 8 },
      { day: 'Thu', condition: 'Showers', lowC: 4, highC: 7 },
      { day: 'Fri', condition: 'Clear', lowC: 2, highC: 9 },
    ],
  },
  {
    city: 'London',
    region: 'UK',
    tempC: 11,
    condition: 'Light Overcast',
    humidity: 76,
    windKmh: 21,
    uv: 2,
    hourlyC: [
      { hour: '9a', tempC: 9 },
      { hour: '12p', tempC: 11 },
      { hour: '3p', tempC: 12 },
      { hour: '6p', tempC: 10 },
      { hour: '9p', tempC: 8 },
      { hour: '12a', tempC: 7 },
    ],
    forecast: [
      { day: 'Today', condition: 'Overcast', lowC: 7, highC: 12 },
      { day: 'Tue', condition: 'Drizzle', lowC: 8, highC: 11 },
      { day: 'Wed', condition: 'Partly Cloudy', lowC: 6, highC: 12 },
      { day: 'Thu', condition: 'Sunny', lowC: 5, highC: 13 },
      { day: 'Fri', condition: 'Clear', lowC: 6, highC: 12 },
    ],
  },
  {
    city: 'Tokyo',
    region: 'JP',
    tempC: 14,
    condition: 'Clear Evening',
    humidity: 51,
    windKmh: 11,
    uv: 4,
    hourlyC: [
      { hour: '9a', tempC: 11 },
      { hour: '12p', tempC: 14 },
      { hour: '3p', tempC: 15 },
      { hour: '6p', tempC: 13 },
      { hour: '9p', tempC: 11 },
      { hour: '12a', tempC: 9 },
    ],
    forecast: [
      { day: 'Today', condition: 'Clear', lowC: 8, highC: 15 },
      { day: 'Tue', condition: 'Sunny', lowC: 9, highC: 16 },
      { day: 'Wed', condition: 'Partly Cloudy', lowC: 10, highC: 15 },
      { day: 'Thu', condition: 'Rain', lowC: 9, highC: 12 },
      { day: 'Fri', condition: 'Sunny', lowC: 8, highC: 15 },
    ],
  },
];

export const SEED_SHELF_ITEMS: ShelfItem[] = [
  {
    id: 'sh-1',
    shelfId: 'work',
    name: 'vayli-windows-build-rc2.zip',
    sizeBytes: 18_420_000,
    mimeType: 'application/zip',
    addedAt: now - 1000 * 60 * 35,
  },
  {
    id: 'sh-2',
    shelfId: 'work',
    name: 'Product-Launch-Brief.docx',
    sizeBytes: 428_000,
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    addedAt: now - 1000 * 60 * 80,
  },
  {
    id: 'sh-3',
    shelfId: 'work',
    name: 'Notch-Spec-v3.pdf',
    sizeBytes: 2_140_000,
    mimeType: 'application/pdf',
    addedAt: now - 1000 * 60 * 110,
  },
  {
    id: 'sh-4',
    shelfId: 'work',
    name: 'Invoice-Dec-2026.pdf',
    sizeBytes: 184_500,
    mimeType: 'application/pdf',
    addedAt: now - 1000 * 60 * 160,
  },
  {
    id: 'sh-5',
    shelfId: 'work',
    name: 'Workspace-Moodboard.jpg',
    sizeBytes: 1_450_000,
    mimeType: 'image/jpeg',
    addedAt: now - 1000 * 60 * 210,
    previewUrl: SAMPLE_PHOTO_URL,
  },
];

const todayISO = new Date().toISOString().slice(0, 10);

export const SEED_CALENDAR_EVENTS: CalendarEvent[] = [
  {
    id: 'cal-1',
    title: 'Design Review: Notch Transitions',
    dateISO: todayISO,
    time: '14:30',
    kind: 'event',
  },
  {
    id: 'cal-2',
    title: 'Send invoice to Northstar Studio',
    dateISO: todayISO,
    time: '16:00',
    kind: 'reminder',
  },
  {
    id: 'cal-3',
    title: 'Team Sync — Windows Release',
    dateISO: todayISO,
    time: '17:30',
    kind: 'event',
  },
  {
    id: 'cal-4',
    title: 'Back up local vault snapshot',
    dateISO: todayISO,
    time: '19:00',
    kind: 'reminder',
  },
  {
    id: 'cal-5',
    title: 'Winter Solstice (Public Calendar)',
    dateISO: '2026-12-21',
    time: '09:00',
    kind: 'holiday',
  },
  {
    id: 'cal-6',
    title: 'Christmas Day (Public Holiday)',
    dateISO: '2026-12-25',
    time: '00:00',
    kind: 'holiday',
  },
];

export const SEED_NOTIFICATIONS: NotchNotification[] = [
  {
    id: 'notif-1',
    title: 'Design Review in 24 minutes',
    body: 'Google Meet link ready in Calendar · 14:30',
    source: 'Calendar',
    timestamp: now - 1000 * 60 * 4,
    severity: 'info',
    read: false,
    actionToolId: 'calendar',
  },
  {
    id: 'notif-2',
    title: 'Focus session 2 of 4 active',
    body: '18 minutes left in current Pomodoro sprint.',
    source: 'Timers & Focus',
    timestamp: now - 1000 * 60 * 9,
    severity: 'success',
    read: true,
    actionToolId: 'timers',
  },
];
