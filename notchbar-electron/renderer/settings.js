/**
 * Settings Window Logic.
 */
'use strict';

const ALL_TOOLS = [
  ['home', 'Home'],
  ['clipboard', 'Clipboard History'],
  ['notes', 'Notes'],
  ['links', 'Links'],
  ['weather', 'Weather'],
  ['units', 'Units'],
  ['drop', 'Drop'],
  ['shelf', 'File Shelf'],
  ['converter', 'File Converter'],
  ['timers', 'Timers & Focus'],
  ['calendar', 'Calendar'],
  ['clock', 'Clock'],
  ['screentime', 'Screen Time'],
  ['system', 'System'],
  ['message', 'Message'],
  ['aicoding', 'AI Coding'],
  ['analytics', 'Analytics'],
  ['revenue', 'Revenue'],
];

async function initSettings() {
  const [settings, displays] = await Promise.all([
    window.notchAPI.getSettings(),
    window.notchAPI.getDisplays(),
  ]);

  const monSel = document.getElementById('monitorIndex');
  monSel.innerHTML = displays
    .map((d) => `<option value="${d.index}">${d.label}${d.primary ? ' (Primary)' : ''}</option>`)
    .join('');

  document.getElementById('compactDisplay').value = settings.compactDisplay;
  document.getElementById('hotkey').value = settings.hotkey;
  monSel.value = String(settings.monitorIndex || 0);
  document.getElementById('animationIntensity').value = settings.animationIntensity;
  document.getElementById('accentColor').value = settings.accentColor;
  document.getElementById('startWithWindows').checked = Boolean(settings.startWithWindows);
  document.getElementById('hideOnFullscreen').checked = Boolean(settings.hideOnFullscreen);
  document.getElementById('notifMode').value = settings.notificationAllowDenyMode || 'deny';
  document.getElementById('notifList').value = (settings.notificationFilterList || []).join(', ');

  const save = (patch) => window.notchAPI.updateSettings(patch);

  document.getElementById('compactDisplay').onchange = (e) => save({ compactDisplay: e.target.value });
  document.getElementById('hotkey').onchange = (e) => save({ hotkey: e.target.value });
  monSel.onchange = (e) => save({ monitorIndex: Number(e.target.value) });
  document.getElementById('animationIntensity').onchange = (e) => save({ animationIntensity: e.target.value });
  document.getElementById('accentColor').onchange = (e) => save({ accentColor: e.target.value });
  document.getElementById('startWithWindows').onchange = (e) => save({ startWithWindows: e.target.checked });
  document.getElementById('hideOnFullscreen').onchange = (e) => save({ hideOnFullscreen: e.target.checked });
  document.getElementById('notifMode').onchange = (e) => save({ notificationAllowDenyMode: e.target.value });
  document.getElementById('notifList').onchange = (e) =>
    save({
      notificationFilterList: e.target.value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });

  document.getElementById('grantNotifBtn').onclick = async () => {
    const st = await window.notchAPI.requestNotificationAccess();
    document.getElementById('notifStatus').textContent = `Access: ${st.status}`;
  };

  window.notchAPI.onNotificationStatus((st) => {
    document.getElementById('notifStatus').textContent = `WinRT Status: ${st.status}`;
  });

  document.querySelectorAll('[data-test]').forEach((b) => {
    b.onclick = () => window.notchAPI.triggerTestEvent(b.dataset.test);
  });

  // 18 tool toggles
  const enabled = new Set(settings.enabledTools || ALL_TOOLS.map((t) => t[0]));
  const grid = document.getElementById('toolsGrid');
  grid.innerHTML = ALL_TOOLS.map(
    ([id, label]) =>
      `<label style="background:#09090b;padding:6px 10px;border-radius:10px"><span>${label}</span><input type="checkbox" data-tool-tog="${id}" ${enabled.has(id) ? 'checked' : ''} /></label>`
  ).join('');

  grid.querySelectorAll('[data-tool-tog]').forEach((box) => {
    box.onchange = () => {
      if (box.checked) enabled.add(box.dataset.toolTog);
      else enabled.delete(box.dataset.toolTog);
      save({ enabledTools: Array.from(enabled) });
    };
  });

  // Encrypted key vault
  const keyInputs = {
    plausible: 'keyPlausible',
    datafast: 'keyDatafast',
    stripe: 'keyStripe',
    gumroad: 'keyGumroad',
  };
  for (const [k, elId] of Object.entries(keyInputs)) {
    if (settings.keyStatus && settings.keyStatus[k]) {
      document.getElementById(elId).placeholder = '•••••••• (Stored encrypted)';
    }
  }
  document.querySelectorAll('[data-save-key]').forEach((btn) => {
    btn.onclick = async () => {
      const name = btn.dataset.saveKey;
      const inp = document.getElementById(keyInputs[name]);
      await window.notchAPI.setSecret(name, inp.value.trim());
      inp.value = '';
      inp.placeholder = '•••••••• (Saved encrypted)';
    };
  });
}

initSettings();
