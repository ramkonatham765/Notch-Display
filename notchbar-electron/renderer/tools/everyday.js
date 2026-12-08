/**
 * Everyday tools (5): Clipboard History, Notes, Links, Weather, Units.
 */
'use strict';

window.NotchTools = window.NotchTools || {};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

window.NotchTools.clipboard = async (root, state) => {
  const items = await window.notchAPI.getClipboard();
  root.innerHTML = `
    <div class="row" style="margin-bottom:10px">
      <input id="clipSearch" placeholder="Search clipboard (passwords skipped automatically)..." style="flex:1" />
    </div>
    <div id="clipList"></div>
  `;
  const renderList = (q = '') => {
    const query = q.trim().toLowerCase();
    const list = items.filter(
      (x) =>
        !query ||
        x.content.toLowerCase().includes(query) ||
        (x.sourceApp || '').toLowerCase().includes(query)
    );
    const el = root.querySelector('#clipList');
    if (!list.length) {
      el.innerHTML = `<div class="list-item" style="color:#64748b">Copy text, links, or screenshots anywhere on Windows.</div>`;
      return;
    }
    el.innerHTML = list
      .map(
        (x) => `
        <div class="list-item between">
          <div style="min-width:0;flex:1">
            <div style="font-size:10px;color:#64748b">${x.pinned ? '📌 Pinned · ' : ''}${esc(x.sourceApp)} · ${esc(x.kind)}</div>
            ${
              x.kind === 'image' && x.imageData
                ? `<img src="${x.imageData}" style="max-height:48px;border-radius:6px;margin-top:4px" />`
                : `<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.content)}</div>`
            }
          </div>
          <div class="row">
            <button class="btn-ghost" data-act="pin" data-id="${x.id}">${x.pinned ? 'Unpin' : 'Pin'}</button>
            <button class="btn-primary" data-act="paste" data-id="${x.id}">Paste</button>
            <button class="btn-ghost" data-act="del" data-id="${x.id}">✕</button>
          </div>
        </div>`
      )
      .join('');

    el.querySelectorAll('button').forEach((btn) => {
      btn.onclick = async () => {
        const id = btn.dataset.id;
        const act = btn.dataset.act;
        if (act === 'pin') {
          await window.notchAPI.toggleClipboardPin(id);
          window.NotchTools.clipboard(root, state);
        } else if (act === 'del') {
          await window.notchAPI.deleteClipboard(id);
          window.NotchTools.clipboard(root, state);
        } else if (act === 'paste') {
          const item = items.find((i) => i.id === id);
          state.collapse();
          await window.notchAPI.pasteClipboardItem(item);
        }
      };
    });
  };
  root.querySelector('#clipSearch').oninput = (e) => renderList(e.target.value);
  renderList();
};

window.NotchTools.notes = async (root) => {
  let notes = await window.notchAPI.getNotes();
  let selectedId = (notes[0] && notes[0].id) || null;

  const draw = () => {
    const active = notes.find((n) => n.id === selectedId) || notes[0];
    if (active) selectedId = active.id;

    root.innerHTML = `
      <div style="display:grid;grid-template-columns:190px 1fr;gap:10px;height:100%">
        <div class="card" style="display:flex;flex-direction:column;gap:6px">
          <button id="newNoteBtn" class="btn-primary" style="width:100%">+ New Note</button>
          <div style="overflow-y:auto;flex:1">
            ${notes
              .map(
                (n) => `
              <div class="list-item between" data-select="${n.id}" style="cursor:pointer;${
                  n.id === selectedId ? 'border-color:#fff' : ''
                }">
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${
                  n.pinned ? '📌 ' : ''
                }${esc(n.title)}</span>
              </div>`
              )
              .join('')}
          </div>
        </div>
        <div class="card" style="display:flex;flex-direction:column;gap:8px">
          ${
            active
              ? `
            <div class="between">
              <input id="noteTitle" value="${esc(active.title)}" style="flex:1;font-weight:600" />
              <button id="pinNoteBtn" class="btn-ghost">${active.pinned ? 'Unpin' : 'Pin'}</button>
              <button id="delNoteBtn" class="btn-ghost">Delete</button>
            </div>
            <textarea id="noteBody" rows="4" placeholder="Write a quick note...">${esc(active.body)}</textarea>
            <div class="card-label" style="margin:2px 0 0">Checklist</div>
            <div style="max-height:90px;overflow-y:auto">
              ${(active.checklist || [])
                .map(
                  (c) => `
                <label class="row" style="font-size:12px;margin-bottom:4px">
                  <input type="checkbox" data-chk="${c.id}" ${c.done ? 'checked' : ''} />
                  <span style="${c.done ? 'text-decoration:line-through;color:#64748b' : ''}">${esc(c.text)}</span>
                </label>`
                )
                .join('')}
            </div>
            <div class="row">
              <input id="newCheckTxt" placeholder="Add checklist item..." style="flex:1" />
              <button id="addCheckBtn" class="btn-ghost">Add</button>
            </div>`
              : '<div style="color:#64748b">No notes yet.</div>'
          }
        </div>
      </div>
    `;

    root.querySelector('#newNoteBtn').onclick = async () => {
      const n = { id: `note-${Date.now()}`, title: 'Untitled Note', pinned: false, body: '', checklist: [], updatedAt: Date.now() };
      notes.unshift(n);
      selectedId = n.id;
      await window.notchAPI.saveNotes(notes);
      draw();
    };
    root.querySelectorAll('[data-select]').forEach((el) => {
      el.onclick = () => {
        selectedId = el.dataset.select;
        draw();
      };
    });
    if (!active) return;

    const persist = () => window.notchAPI.saveNotes(notes);
    root.querySelector('#noteTitle').oninput = (e) => {
      active.title = e.target.value;
      persist();
    };
    root.querySelector('#noteBody').oninput = (e) => {
      active.body = e.target.value;
      persist();
    };
    root.querySelector('#pinNoteBtn').onclick = async () => {
      active.pinned = !active.pinned;
      await persist();
      draw();
    };
    root.querySelector('#delNoteBtn').onclick = async () => {
      notes = notes.filter((n) => n.id !== active.id);
      selectedId = notes[0]?.id || null;
      await persist();
      draw();
    };
    root.querySelectorAll('[data-chk]').forEach((box) => {
      box.onchange = async () => {
        const item = active.checklist.find((c) => c.id === box.dataset.chk);
        if (item) item.done = box.checked;
        await persist();
        draw();
      };
    });
    root.querySelector('#addCheckBtn').onclick = async () => {
      const inp = root.querySelector('#newCheckTxt');
      if (!inp.value.trim()) return;
      active.checklist.push({ id: `c-${Date.now()}`, text: inp.value.trim(), done: false });
      await persist();
      draw();
    };
  };
  draw();
};

window.NotchTools.links = async (root) => {
  let links = await window.notchAPI.getLinks();
  let engine = 'google';
  const ENGINES = {
    google: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
    youtube: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
    github: (q) => `https://github.com/search?q=${encodeURIComponent(q)}`,
    stackoverflow: (q) => `https://stackoverflow.com/search?q=${encodeURIComponent(q)}`,
  };

  const draw = () => {
    root.innerHTML = `
      <div class="card" style="margin-bottom:10px">
        <div class="row" style="margin-bottom:8px">
          <input id="webQ" placeholder="Search the web directly from your notch..." style="flex:1" />
          <button id="webGo" class="btn-primary">Search</button>
        </div>
        <div class="row">
          ${Object.keys(ENGINES)
            .map(
              (k) => `<button class="${k === engine ? 'btn-primary' : 'btn-ghost'}" data-eng="${k}">${k}</button>`
            )
            .join('')}
        </div>
      </div>
      <div class="card">
        <div class="between" style="margin-bottom:8px">
          <span class="card-label" style="margin:0">Saved Links</span>
          <div class="row">
            <input id="newLinkTitle" placeholder="Label" style="width:110px" />
            <input id="newLinkUrl" placeholder="https://..." style="width:200px" />
            <button id="addLinkBtn" class="btn-ghost">+ Save</button>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          ${links
            .map(
              (l) => `
            <div class="list-item row" style="margin:0">
              <button class="btn-ghost" data-open="${esc(l.url)}">${esc(l.title)}</button>
              <button class="btn-ghost" data-del-link="${l.id}" style="padding:2px 6px">✕</button>
            </div>`
            )
            .join('')}
        </div>
      </div>
    `;
    root.querySelector('#webGo').onclick = () => {
      const q = root.querySelector('#webQ').value.trim();
      if (q) window.notchAPI.openExternal(ENGINES[engine](q));
    };
    root.querySelectorAll('[data-eng]').forEach((b) => {
      b.onclick = () => {
        engine = b.dataset.eng;
        draw();
      };
    });
    root.querySelectorAll('[data-open]').forEach((b) => {
      b.onclick = () => window.notchAPI.openExternal(b.dataset.open);
    });
    root.querySelectorAll('[data-del-link]').forEach((b) => {
      b.onclick = async () => {
        links = links.filter((l) => l.id !== b.dataset.delLink);
        await window.notchAPI.saveLinks(links);
        draw();
      };
    });
    root.querySelector('#addLinkBtn').onclick = async () => {
      const t = root.querySelector('#newLinkTitle').value.trim();
      const u = root.querySelector('#newLinkUrl').value.trim();
      if (!t || !u) return;
      links.push({ id: `lnk-${Date.now()}`, title: t, url: /^https?:\/\//i.test(u) ? u : `https://${u}` });
      await window.notchAPI.saveLinks(links);
      draw();
    };
  };
  draw();
};

window.NotchTools.weather = async (root) => {
  root.innerHTML = `<div class="card">Loading live Open-Meteo weather...</div>`;
  const load = async (city) => {
    try {
      const w = await window.notchAPI.getWeather(city);
      const fmt = (c) => (w.unit === 'F' ? `${Math.round((c * 9) / 5 + 32)}°F` : `${Math.round(c)}°C`);
      root.innerHTML = `
        <div class="between" style="margin-bottom:10px">
          <div class="row">
            <input id="cityInp" value="${esc(w.city)}" placeholder="City name..." />
            <button id="cityGo" class="btn-primary">Update</button>
          </div>
          <button id="unitToggle" class="btn-ghost">Unit: °${w.unit}</button>
        </div>
        <div class="bento-grid">
          <div class="card">
            <div class="card-label">${esc(w.city)}</div>
            <div class="big-num">${fmt(w.current.temperature_2m)}</div>
            <div style="font-size:12px;color:#94a3b8;margin-top:6px">
              Humidity ${w.current.relative_humidity_2m}% · Wind ${w.current.wind_speed_10m} km/h
            </div>
          </div>
          <div class="card" style="grid-column:span 2">
            <div class="card-label">Next Hours</div>
            <div class="row" style="overflow-x:auto;gap:12px">
              ${w.hourly
                .slice(0, 7)
                .map((h) => `<div style="text-align:center;font-size:11px"><div style="color:#64748b">${h.time}</div><b>${fmt(h.tempC)}</b></div>`)
                .join('')}
            </div>
            <div class="card-label" style="margin-top:10px">5-Day Forecast</div>
            <div class="row" style="justify-content:space-between;font-size:11px">
              ${w.daily
                .map((d) => `<div><div style="color:#64748b">${d.date.slice(5)}</div><b>${fmt(d.maxC)}</b> / ${fmt(d.minC)}<div style="color:#64748b">UV ${d.uv}</div></div>`)
                .join('')}
            </div>
          </div>
        </div>
      `;
      root.querySelector('#cityGo').onclick = () => load(root.querySelector('#cityInp').value);
      root.querySelector('#unitToggle').onclick = async () => {
        await window.notchAPI.updateSettings({ weatherUnit: w.unit === 'C' ? 'F' : 'C' });
        load();
      };
    } catch (err) {
      root.innerHTML = `<div class="card">Weather unavailable offline: ${esc(err.message)}</div>`;
    }
  };
  load();
};

window.NotchTools.units = async (root) => {
  const CATS = {
    currency: ['USD', 'INR', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'SGD'],
    length: ['ft', 'cm', 'm', 'km', 'mm', 'mi', 'yd', 'in'],
    weight: ['kg', 'g', 'mg', 'lb', 'oz'],
    temperature: ['C', 'F', 'K'],
    data: ['GB', 'MB', 'KB', 'TB', 'B'],
    volume: ['L', 'mL', 'gal', 'qt', 'cup'],
    speed: ['km/h', 'mph', 'm/s', 'knot'],
    time: ['h', 'min', 's', 'ms', 'd'],
  };
  let cat = 'currency';
  let fromU = 'USD';
  let toU = 'INR';
  let val = 249;

  const draw = async () => {
    const res = await window.notchAPI.convertUnit({ category: cat, value: val, fromUnit: fromU, toUnit: toU, saveHistory: false });
    root.innerHTML = `
      <div class="row" style="flex-wrap:wrap;margin-bottom:10px">
        ${Object.keys(CATS)
          .map((c) => `<button class="${c === cat ? 'btn-primary' : 'btn-ghost'}" data-cat="${c}">${c}</button>`)
          .join('')}
      </div>
      <div class="card" style="margin-bottom:10px">
        <div class="row">
          <input id="unitVal" type="number" value="${val}" style="width:110px" />
          <select id="fromSel">${CATS[cat].map((u) => `<option ${u === fromU ? 'selected' : ''}>${u}</option>`).join('')}</select>
          <button id="swapBtn" class="btn-ghost">⇄</button>
          <select id="toSel">${CATS[cat].map((u) => `<option ${u === toU ? 'selected' : ''}>${u}</option>`).join('')}</select>
          <div class="big-num" style="margin-left:auto">${res.output.toFixed(2)} ${esc(toU)}</div>
          <button id="saveUnitBtn" class="btn-primary">Save</button>
        </div>
      </div>
      <div class="card">
        <div class="card-label">Recent Conversions</div>
        ${(res.recent || []).map((r) => `<div class="list-item">${esc(r.summary)}</div>`).join('') || '<div style="color:#64748b;font-size:12px">No saved conversions yet.</div>'}
      </div>
    `;
    root.querySelectorAll('[data-cat]').forEach((b) => {
      b.onclick = () => {
        cat = b.dataset.cat;
        fromU = CATS[cat][0];
        toU = CATS[cat][1];
        draw();
      };
    });
    root.querySelector('#unitVal').onchange = (e) => { val = Number(e.target.value); draw(); };
    root.querySelector('#fromSel').onchange = (e) => { fromU = e.target.value; draw(); };
    root.querySelector('#toSel').onchange = (e) => { toU = e.target.value; draw(); };
    root.querySelector('#swapBtn').onclick = () => { [fromU, toU] = [toU, fromU]; draw(); };
    root.querySelector('#saveUnitBtn').onclick = async () => {
      await window.notchAPI.convertUnit({ category: cat, value: val, fromUnit: fromU, toUnit: toU, saveHistory: true });
      draw();
    };
  };
  draw();
};
