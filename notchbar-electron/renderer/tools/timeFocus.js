/**
 * Time & Focus tools (4): Timers & Focus, Calendar, Clock, Screen Time.
 */
'use strict';

window.NotchTools = window.NotchTools || {};

function escT(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function fmtMmSs(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

window.NotchTools.timers = async (root, state) => {
  const [t, water, alarms] = await Promise.all([
    window.notchAPI.getTimerState(),
    window.notchAPI.getWaterState(),
    window.notchAPI.getAlarms(),
  ]);
  const val = t.mode === 'stopwatch' ? t.elapsedSeconds : t.remainingSeconds;
  root.innerHTML = `
    <div class="bento-grid">
      <div class="card">
        <div class="card-label">${escT(t.mode)} · ${escT(t.phase)} (${t.sessionIndex}/${t.totalSessions})</div>
        <div id="timerReadout" class="big-num">${fmtMmSs(val)}</div>
        <div class="row" style="margin-top:10px;flex-wrap:wrap">
          <button id="tToggle" class="btn-primary">${t.running ? 'Pause' : 'Start'}</button>
          <button id="tReset" class="btn-ghost">Reset</button>
          <button id="tModePomo" class="btn-ghost">Pomodoro</button>
          <button id="tModeSw" class="btn-ghost">Stopwatch</button>
        </div>
      </div>
      <div class="card">
        <div class="card-label">Water Reminder</div>
        <div class="big-num">${water.glassesToday} / ${water.settings.dailyGoalGlasses}</div>
        <div style="font-size:11px;color:#94a3b8">Every ${water.settings.intervalMinutes} min</div>
        <div class="row" style="margin-top:10px">
          <button id="drankBtn" class="btn-primary">I drank</button>
          <button id="testWaterBtn" class="btn-ghost">Test Bot</button>
        </div>
      </div>
      <div class="card">
        <div class="card-label">Alarms (Persisted in Main)</div>
        <div class="row" style="margin-bottom:6px">
          <input id="alarmTime" type="time" value="09:00" style="width:110px" />
          <input id="alarmLabel" placeholder="Label" style="flex:1" />
          <button id="addAlarmBtn" class="btn-primary">+</button>
        </div>
        <div style="max-height:80px;overflow-y:auto">
          ${(alarms || [])
            .map((a) => `<div class="list-item between"><span>⏰ ${escT(a.time)} ${escT(a.label)}</span><button class="btn-ghost" data-del-al="${a.id}">✕</button></div>`)
            .join('')}
        </div>
        <button id="testAlarmBtn" class="btn-ghost" style="margin-top:4px;width:100%">Test Ringing Alarm</button>
      </div>
    </div>
  `;

  root.querySelector('#tToggle').onclick = async () => {
    await window.notchAPI.setTimerState({ ...t, running: !t.running });
    window.NotchTools.timers(root, state);
  };
  root.querySelector('#tReset').onclick = async () => {
    await window.notchAPI.setTimerState({
      ...t,
      running: false,
      remainingSeconds: (t.focusMinutes || 25) * 60,
      elapsedSeconds: 0,
    });
    window.NotchTools.timers(root, state);
  };
  root.querySelector('#tModePomo').onclick = async () => {
    await window.notchAPI.setTimerState({ ...t, mode: 'pomodoro', running: false, remainingSeconds: 1500 });
    window.NotchTools.timers(root, state);
  };
  root.querySelector('#tModeSw').onclick = async () => {
    await window.notchAPI.setTimerState({ ...t, mode: 'stopwatch', running: false, elapsedSeconds: 0 });
    window.NotchTools.timers(root, state);
  };
  root.querySelector('#drankBtn').onclick = async () => {
    await window.notchAPI.logWaterDrank();
    state.eye.flashHydrated();
    window.NotchTools.timers(root, state);
  };
  root.querySelector('#testWaterBtn').onclick = () => window.notchAPI.triggerTestEvent('water');
  root.querySelector('#testAlarmBtn').onclick = () => window.notchAPI.triggerTestEvent('alarm');
  root.querySelector('#addAlarmBtn').onclick = async () => {
    const next = [...(alarms || []), {
      id: `al-${Date.now()}`,
      time: root.querySelector('#alarmTime').value,
      label: root.querySelector('#alarmLabel').value || 'Alarm',
      enabled: true,
      lastFired: '',
    }];
    await window.notchAPI.saveAlarms(next);
    window.NotchTools.timers(root, state);
  };
  root.querySelectorAll('[data-del-al]').forEach((b) => {
    b.onclick = async () => {
      await window.notchAPI.saveAlarms((alarms || []).filter((a) => a.id !== b.dataset.delAl));
      window.NotchTools.timers(root, state);
    };
  });
};

window.NotchTools.calendar = async (root, state) => {
  const data = await window.notchAPI.getCalendar();
  const today = new Date().toISOString().slice(0, 10);
  const all = [...(data.events || []), ...(data.holidays || []), ...(data.subscribedEvents || [])].sort(
    (a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
  );

  root.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div class="card">
        <div class="card-label">Add Event / Reminder</div>
        <div style="display:flex;flex-direction:column;gap:6px">
          <input id="evTitle" placeholder="Event title (e.g. Design Review)" />
          <div class="row">
            <input id="evDate" type="date" value="${today}" style="flex:1" />
            <input id="evTime" type="time" value="15:00" />
          </div>
          <button id="saveEvBtn" class="btn-primary">Save Event</button>
          <div class="row" style="margin-top:6px">
            <input id="icsUrl" placeholder="Subscribe .ics calendar URL..." style="flex:1" />
            <button id="subIcsBtn" class="btn-ghost">Subscribe</button>
          </div>
          <button id="testCalBtn" class="btn-ghost">Preview Calendar Notch Pop</button>
        </div>
      </div>
      <div class="card" style="overflow-y:auto;max-height:260px">
        <div class="card-label">Upcoming Schedule & Holidays</div>
        ${all
          .slice(0, 14)
          .map(
            (e) => `
          <div class="list-item between">
            <div><b>${escT(e.title)}</b><div style="font-size:10px;color:#64748b">${escT(e.date)} · ${escT(e.time)}</div></div>
            ${!e.category ? `<button class="btn-ghost" data-del-ev="${e.id}">✕</button>` : `<span style="font-size:10px;color:#38bdf8">${escT(e.category)}</span>`}
          </div>`
          )
          .join('')}
      </div>
    </div>
  `;
  root.querySelector('#saveEvBtn').onclick = async () => {
    const title = root.querySelector('#evTitle').value.trim();
    if (!title) return;
    await window.notchAPI.saveCalendarEvent({
      title,
      date: root.querySelector('#evDate').value,
      time: root.querySelector('#evTime').value,
      remindMinutesBefore: 5,
    });
    window.NotchTools.calendar(root, state);
  };
  root.querySelector('#subIcsBtn').onclick = async () => {
    await window.notchAPI.subscribeCalendarIcs(root.querySelector('#icsUrl').value);
    window.NotchTools.calendar(root, state);
  };
  root.querySelector('#testCalBtn').onclick = () => window.notchAPI.triggerTestEvent('calendar');
  root.querySelectorAll('[data-del-ev]').forEach((b) => {
    b.onclick = async () => {
      await window.notchAPI.deleteCalendarEvent(b.dataset.delEv);
      window.NotchTools.calendar(root, state);
    };
  });
};

window.NotchTools.clock = async (root, state) => {
  let clocks = await window.notchAPI.getWorldClocks();
  const draw = () => {
    const now = new Date();
    root.innerHTML = `
      <div class="row" style="margin-bottom:10px">
        <input id="clkCity" placeholder="City label (e.g. Berlin)" />
        <input id="clkTz" placeholder="IANA Zone (e.g. Europe/Berlin)" style="flex:1" />
        <button id="addClkBtn" class="btn-primary">+ Add Clock</button>
      </div>
      <div class="bento-grid">
        ${clocks
          .map((c) => {
            let timeStr = '--:--';
            try {
              timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: c.timeZone });
            } catch {
              timeStr = 'Invalid TZ';
            }
            return `<div class="card">
              <div class="between"><span class="card-label">${escT(c.city)}</span><button class="btn-ghost" data-del-clk="${c.id}">✕</button></div>
              <div class="big-num">${timeStr}</div>
              <div style="font-size:10px;color:#64748b">${escT(c.timeZone)}</div>
            </div>`;
          })
          .join('')}
      </div>
    `;
    root.querySelector('#addClkBtn').onclick = async () => {
      const city = root.querySelector('#clkCity').value.trim();
      const timeZone = root.querySelector('#clkTz').value.trim();
      if (!city || !timeZone) return;
      clocks.push({ id: `clk-${Date.now()}`, city, timeZone });
      await window.notchAPI.saveWorldClocks(clocks);
      draw();
    };
    root.querySelectorAll('[data-del-clk]').forEach((b) => {
      b.onclick = async () => {
        clocks = clocks.filter((c) => c.id !== b.dataset.delClk);
        await window.notchAPI.saveWorldClocks(clocks);
        draw();
      };
    });
  };
  draw();
};

window.NotchTools.screentime = async (root) => {
  const st = await window.notchAPI.getScreenTime();
  const mins = Math.round((st.totalSecondsToday || 0) / 60);
  root.innerHTML = `
    <div style="display:grid;grid-template-columns:220px 1fr;gap:10px">
      <div class="card">
        <div class="card-label">Today Total (SQLite)</div>
        <div class="big-num">${Math.floor(mins / 60)}h ${mins % 60}m</div>
        <div style="font-size:11px;color:#94a3b8;margin-top:8px">7-Day History</div>
        ${(st.history || [])
          .map((h) => `<div class="between" style="font-size:11px;margin-top:4px"><span>${h.day.slice(5)}</span><b>${Math.round(h.total / 60)}m</b></div>`)
          .join('')}
      </div>
      <div class="card" style="overflow-y:auto;max-height:260px">
        <div class="card-label">Time Per App Today</div>
        ${
          (st.appsToday || []).length
            ? st.appsToday
                .map((a) => `<div class="list-item between"><span>${escT(a.app_name)}</span><b>${Math.max(1, Math.round(a.seconds / 60))}m</b></div>`)
                .join('')
            : '<div style="color:#64748b;font-size:12px">Tracking active Windows apps every second...</div>'
        }
      </div>
    </div>
  `;
};
