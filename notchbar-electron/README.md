# NotchBar — Native Windows Dynamic Island & Eye Notch (Electron)

A production-ready Windows 10/11 Dynamic Island & top-edge notch workspace built with Electron, `contextIsolation: true`, `contextBridge`, SQLite (`better-sqlite3`), `sharp`, `systeminformation`, `active-win`, Express + WebSocket LAN Drop, and a native C#/.NET 8 WinRT helper for live Windows notifications and System Media Transport Controls (SMTC).

---

## Prerequisites (Windows 10 / 11)
1. **Node.js 20+** (LTS recommended) and **npm 10+**
2. **.NET 8 SDK** (`winget install Microsoft.DotNet.SDK.8`) — required to build `NotchBarHelper.exe` for Windows Toast Notifications & SMTC media controls.
3. **Windows Build Tools** (Visual Studio C++ Desktop workload or `npm install --global windows-build-tools` if prebuilds for `better-sqlite3` / `sharp` are unavailable).

---

## Quick Start (Development)
```powershell
cd notchbar-electron
npm install
npm run build:assets
npm run build:helper
npm test
npm start
```

- Press **`Alt+V`** (or hover/click the top-center notch) to expand/collapse.
- Right-click the **NotchBar Tray Icon** to toggle **Show/Hide**, **Compact Display (`Eye Notch Only` / `Battery + Time`)**, **Start with Windows**, or **Settings**.

---

## Build Windows Installer (.exe) & Portable Build
```powershell
cd notchbar-electron
npm run build:helper
npm run build
```
Outputs are written to `notchbar-electron/dist/`:
- `NotchBar-1.0.0-x64-nsis.exe` (Windows Installer)
- `NotchBar-1.0.0-portable.exe` (Portable standalone executable)

---

## Granting Windows Notification Access
NotchBar reads live Windows toast notifications via `Windows.UI.Notifications.Management.UserNotificationListener`.
1. Open **NotchBar Settings** (gear icon or Tray -> **Settings...**).
2. Click **Grant Notification Access (Windows Settings)**, or manually open:
   **Windows Settings → Privacy & security → Notifications**
3. Ensure **Notification access** is **On** and **NotchBar / NotchBarHelper** is allowed.

---

## Start with Windows
Toggle **Start with Windows** either in the System Tray menu or inside **NotchBar Settings**. This calls Electron's `app.setLoginItemSettings({ openAtLogin: true })`.

---

## Troubleshooting Native Modules (`electron-rebuild`)
If `better-sqlite3`, `sharp`, `loudness`, or `active-win` fails with an `ERR_DLOPEN_FAILED` / `NODE_MODULE_VERSION` mismatch error:
```powershell
cd notchbar-electron
npm run rebuild
```
Ensure Python 3 and Visual Studio "Desktop development with C++" are installed before rebuilding native C++ addons.

---

## Test Checklist (18 Tools & Eye Animations)

### Window & Compact Modes
- [ ] Launches at top-center of primary display, frameless, transparent outside `#000000` notch, non-focus-stealing.
- [ ] Clicks outside the notch pass straight through to desktop/apps underneath.
- [ ] Hover (150ms), click, or `Alt+V` smoothly morphs (300ms spring) into `720×420`; mouse leave or `Esc` collapses.
- [ ] **Compact display → Eye Notch Only**: displays animated capsule eyes only.
- [ ] **Compact display → Battery + Time**: displays live clock on left and battery % + charging status on right.
- [ ] Fullscreen app/game automatically hides the notch when **Hide during fullscreen** is enabled.

### Eye & Task Animations
- [ ] **Cursor Tracking & Blinks**: move cursor across all corners; eyes follow smoothly, blink every 2–6s, droop after 2 min idle, and squish on click.
- [ ] **Water Reminder**: click **Test Bot** in Timers → eyes turn sky-blue crescent `^ ^`, tilting water glass + bubbles appear, clicking **I drank** flashes green `"Hydrated!"` checkmark and increments daily count.
- [ ] **Alarm**: click **Test Ringing Alarm** → eyes shake yellow, bell swings/rings, chime plays, **5m Snooze** & **Dismiss** work.
- [ ] **Timer / Pomodoro**: start focus timer → eyes narrow (`focused`), progress ring draws around eyes, remaining minutes appear in notch; completion triggers confetti + jumping celebration.
- [ ] **Calendar Pop**: click **Preview Calendar Notch Pop** → eyes look at calendar alert with event title and `"in 5m"`.
- [ ] **Charging / Low Battery**: plug AC → heart eyes (`love`); <15% battery → angry red eyes + blinking battery %.
- [ ] **Windows Notification**: trigger a Windows toast (or **Test → Notification**) → surprised eyes widen notch for 5s with app name & message.

### All 18 Tools
1. **Clipboard History**: copy text, link, and screenshot; verify password manager entries (`ExcludeClipboardContentFromMonitorProcessing`) are skipped; search, pin, and click **Paste**.
2. **Notes**: create note, type body & check off checklist items, pin, restart app to verify persistence.
3. **Links**: search Google/YouTube/GitHub/StackOverflow and open saved links in default browser.
4. **Weather**: verify Open-Meteo current temp, hourly list, 5-day forecast, city change, and °C/°F toggle.
5. **Units**: test Currency (live + cached fallback), Length, Weight, Temp, Data, Volume, Speed, Time + Save recent.
6. **Drop**: scan QR from phone on same Wi-Fi, enter 4-digit PIN, upload & download a file locally.
7. **File Shelf**: drag a file onto the notch to park it; drag an item out of the shelf into Windows Explorer.
8. **File Converter**: queue PNG/JPG images, convert to JPG/PNG/PDF/ICO with `sharp` + target KB, verify output files.
9. **Timers & Focus**: run Pomodoro, Stopwatch, Water goal, and persistent Alarms.
10. **Calendar**: add/delete event, subscribe to `.ics` URL, verify holidays appear.
11. **Clock**: add/remove timezone city clocks.
12. **Screen Time**: switch between Windows apps and confirm SQLite per-app totals increment every second.
13. **Home**: verify unified summary + live SMTC Now Playing title, thumbnail, Play/Pause/Next/Prev.
14. **System**: verify 1-minute CPU/RAM/Disk graphs, Wi-Fi/network speed, and real Windows volume slider/mute.
15. **Message**: pin scrolling/pulsing colored status message to notch.
16. **AI Coding**: verify token/cost scan of `%USERPROFILE%\.claude\projects` and `%USERPROFILE%\.codex\sessions`.
17. **Analytics**: save Plausible/DataFast key in Settings (`safeStorage`) and verify site visitor metrics.
18. **Revenue**: save Stripe/Gumroad key in Settings (`safeStorage`) and verify today's sales & net balance.
