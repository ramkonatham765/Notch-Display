/**
 * Desktop tools (3): Home (unified dashboard + SMTC Now Playing), System (1-min graphs + real volume), Message.
 */
'use strict';

window.NotchTools = window.NotchTools || {};

function escD(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function sparkSvg(vals, stroke = '#FFFFFF') {
  const arr = vals && vals.length ? vals : [0, 0];
  const pts = arr
    .map((v, i) => `${((i * 120) / Math.max(1, arr.length - 1)).toFixed(1)},${(38 - (Math.min(100, v) / 100) * 32).toFixed(1)}`)
    .join(' ');
  return `<svg viewBox="0 0 120 42" style="width:100%;height:42px"><polyline fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" points="${pts}"/></svg>`;
}

window.NotchTools.home = async (root, state) => {
  const [sysSnap, bat, timer, clips, notes, st, media] = await Promise.all([
    window.notchAPI.getSystemSnapshot(),
    window.notchAPI.getBattery(),
    window.notchAPI.getTimerState(),
    window.notchAPI.getClipboard(),
    window.notchAPI.getNotes(),
    window.notchAPI.getScreenTime(),
    window.notchAPI.getMedia(),
  ]);

  const mins = Math.round((st.totalSecondsToday || 0) / 60);
  const pinnedNote = (notes || []).find((n) => n.pinned) || notes?.[0];
  const latestClip = clips?.[0];
  const rem = timer.mode === 'stopwatch' ? timer.elapsedSeconds : timer.remainingSeconds;
  const mmss = `${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}`;

  root.innerHTML = `
    <div class="bento-grid">
      <div class="card">
        <div class="between">
          <div><div class="card-label">Screen Time</div><div class="big-num">${Math.floor(mins / 60)}h ${mins % 60}m</div></div>
          <div style="text-align:right"><div class="card-label">System</div><div style="font-size:13px;font-weight:600">${sysSnap.latest.cpu}% CPU · ${sysSnap.latest.ram}% RAM</div></div>
        </div>
        <div class="between" style="margin-top:12px;border-top:1px solid rgba(255,255,255,0.08);padding-top:10px;font-size:12px">
          <span>${bat.hasBattery ? `${bat.percent}% ${bat.charging ? '⚡ AC' : 'Battery'}` : 'Desktop AC'}</span>
          <button id="homeOpenSys" class="btn-ghost">Metrics →</button>
        </div>
      </div>

      <div class="card">
        <div class="between"><span class="card-label">Focus Timer</span><button id="homeOpenTimer" class="btn-ghost">Open</button></div>
        <div class="between" style="margin-top:6px">
          <div class="big-num">${mmss}</div>
          <button id="homeStartTimer" class="btn-primary">${timer.running ? 'Pause' : 'Start'}</button>
        </div>
        <div style="margin-top:10px;border-top:1px solid rgba(255,255,255,0.08);padding-top:8px">
          <div class="card-label" style="margin-bottom:4px">Now Playing (SMTC)</div>
          <div class="between">
            ${media.thumbnailBase64 ? `<img src="${media.thumbnailBase64}" style="width:28px;height:28px;border-radius:6px;object-fit:cover" />` : ''}
            <div style="min-width:0;flex:1">
              <div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escD(media.hasMedia ? media.title : 'Nothing playing')}</div>
              <div style="font-size:10px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escD(media.artist || 'Windows Media')}</div>
            </div>
            <div class="row" style="gap:4px">
              <button class="btn-ghost" data-media="previous">⏮</button>
              <button class="btn-primary" data-media="playPause">${media.isPlaying ? '⏸' : '▶'}</button>
              <button class="btn-ghost" data-media="next">⏭</button>
            </div>
          </div>
        </div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;justify-content:space-between">
        <div>
          <div class="card-label">Latest Clipboard</div>
          <div style="font-size:12px;color:#e2e8f0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">
            ${escD(latestClip ? latestClip.content : 'Nothing copied yet')}
          </div>
        </div>
        <div style="border-top:1px solid rgba(255,255,255,0.08);padding-top:8px;margin-top:8px">
          <div class="card-label">Pinned Note</div>
          <div style="font-size:12px;font-weight:600">${escD(pinnedNote ? pinnedNote.title : 'No notes')}</div>
        </div>
      </div>
    </div>
  `;

  root.querySelector('#homeOpenSys').onclick = () => state.selectTool('system');
  root.querySelector('#homeOpenTimer').onclick = () => state.selectTool('timers');
  root.querySelector('#homeStartTimer').onclick = async () => {
    await window.notchAPI.setTimerState({ ...timer, running: !timer.running });
    window.NotchTools.home(root, state);
  };
  root.querySelectorAll('[data-media]').forEach((b) => {
    b.onclick = async () => {
      await window.notchAPI.mediaControl(b.dataset.media);
      setTimeout(() => window.NotchTools.home(root, state), 220);
    };
  });
};

window.NotchTools.system = async (root) => {
  const snap = await window.notchAPI.getSystemSnapshot();
  const { latest, history } = snap;
  root.innerHTML = `
    <div class="bento-grid" style="margin-bottom:10px">
      <div class="card"><div class="between"><span class="card-label">CPU Load</span><b>${latest.cpu}%</b></div>${sparkSvg(history.cpu, '#38BDF8')}</div>
      <div class="card"><div class="between"><span class="card-label">Memory (${latest.ramUsedGb}/${latest.ramTotalGb} GB)</span><b>${latest.ram}%</b></div>${sparkSvg(history.ram, '#34D399')}</div>
      <div class="card"><div class="between"><span class="card-label">Disk</span><b>${latest.disk}%</b></div>${sparkSvg(history.disk, '#A78BFA')}</div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div class="card">
        <div class="between"><span class="card-label">Wi-Fi & Network</span><b>${escD(latest.wifiSsid)}</b></div>
        <div style="font-size:13px;margin-top:6px">⬇ ${latest.netDownKbps} KB/s · ⬆ ${latest.netUpKbps} KB/s ${latest.wifiSpeedMbps ? `· ${latest.wifiSpeedMbps} Mbps` : ''}</div>
      </div>
      <div class="card">
        <div class="between"><span class="card-label">Real Windows Volume</span><b id="volLabel">${latest.muted ? 'Muted' : `${latest.volume}%`}</b></div>
        <div class="row" style="margin-top:6px">
          <input id="volSlider" type="range" min="0" max="100" value="${latest.volume}" style="flex:1;padding:0" />
          <button id="muteBtn" class="btn-ghost">${latest.muted ? 'Unmute' : 'Mute'}</button>
        </div>
      </div>
    </div>
  `;

  root.querySelector('#volSlider').onchange = async (e) => {
    const res = await window.notchAPI.setVolume(Number(e.target.value));
    root.querySelector('#volLabel').textContent = `${res.volume}%`;
  };
  root.querySelector('#muteBtn').onclick = async () => {
    const res = await window.notchAPI.setMuted(!latest.muted);
    latest.muted = res.muted;
    root.querySelector('#volLabel').textContent = res.muted ? 'Muted' : `${res.volume}%`;
    root.querySelector('#muteBtn').textContent = res.muted ? 'Unmute' : 'Mute';
  };
};

window.NotchTools.message = async (root) => {
  const banner = await window.notchAPI.getMessageBanner();
  root.innerHTML = `
    <div class="card" style="display:flex;flex-direction:column;gap:10px">
      <div class="card-label">Pin Scrolling / Pulsing Status Banner on Notch</div>
      <div class="row">
        <input id="msgTxt" value="${escD(banner.text)}" placeholder="Back in 10, grabbing chai..." style="flex:1" />
        <button id="msgToggle" class="btn-primary">${banner.pinned ? 'Update & Pin' : 'Show on Notch'}</button>
        ${banner.pinned ? '<button id="msgClear" class="btn-ghost">Hide</button>' : ''}
      </div>
      <div class="row">
        <select id="msgColor">
          ${['aurora', 'ember', 'mint', 'rose', 'white'].map((c) => `<option value="${c}" ${banner.color === c ? 'selected' : ''}>Colour: ${c}</option>`).join('')}
        </select>
        <select id="msgMotion">
          ${['marquee', 'pulse', 'static'].map((m) => `<option value="${m}" ${banner.motion === m ? 'selected' : ''}>Motion: ${m}</option>`).join('')}
        </select>
      </div>
    </div>
  `;
  root.querySelector('#msgToggle').onclick = async () => {
    await window.notchAPI.saveMessageBanner({
      text: root.querySelector('#msgTxt').value,
      color: root.querySelector('#msgColor').value,
      motion: root.querySelector('#msgMotion').value,
      pinned: true,
    });
    window.NotchTools.message(root);
  };
  const clr = root.querySelector('#msgClear');
  if (clr) {
    clr.onclick = async () => {
      await window.notchAPI.saveMessageBanner({ ...banner, pinned: false });
      window.NotchTools.message(root);
    };
  }
};
