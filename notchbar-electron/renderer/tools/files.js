/**
 * File tools (3): Vayli Drop (LAN QR server), File Shelf (native drag-out), File Converter (sharp).
 */
'use strict';

window.NotchTools = window.NotchTools || {};

function escF(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

window.NotchTools.drop = async (root) => {
  const draw = async () => {
    const st = await window.notchAPI.getDropStatus();
    root.innerHTML = `
      <div style="display:grid;grid-template-columns:190px 1fr;gap:10px">
        <div class="card" style="text-align:center">
          <div class="card-label">Local Wi-Fi QR</div>
          ${st.qrDataUrl ? `<img src="${st.qrDataUrl}" style="width:140px;height:140px;border-radius:10px" />` : ''}
          <div style="font-size:11px;color:#94a3b8;word-break:break-all;margin-top:6px">${escF(st.url)}</div>
          <div class="between" style="margin-top:8px">
            <span style="font-size:12px">PIN: <b>${st.pinEnabled ? escF(st.pin) : 'Off'}</b></span>
            <button id="regenPinBtn" class="btn-ghost">New PIN</button>
          </div>
        </div>
        <div class="card">
          <div class="between" style="margin-bottom:8px">
            <span class="card-label" style="margin:0">Share to Phone / Received on PC</span>
            <button id="shareFileBtn" class="btn-primary">+ Share File</button>
          </div>
          <div style="font-size:11px;color:#64748b;margin-bottom:6px">Inbox: ${escF(st.inboxDir)}</div>
          ${(st.sharedFiles || []).map((f) => `<div class="list-item">📤 ${escF(f.name)} (${Math.round(f.size / 1024)} KB)</div>`).join('')}
          ${(st.receivedFiles || []).map((f) => `<div class="list-item">📥 ${escF(f.name)} (${Math.round(f.size / 1024)} KB)</div>`).join('')}
        </div>
      </div>
    `;
    root.querySelector('#regenPinBtn').onclick = async () => {
      await window.notchAPI.dropRegenPin();
      draw();
    };
    root.querySelector('#shareFileBtn').onclick = async () => {
      const files = await window.notchAPI.pickFiles({ filters: [{ name: 'All Files', extensions: ['*'] }] });
      for (const fp of files) await window.notchAPI.dropAddFile(fp);
      draw();
    };
  };
  draw();
};

window.NotchTools.shelf = (root, state) => {
  state.shelves = state.shelves || { Work: [], Exports: [] };
  state.activeShelf = state.activeShelf || 'Work';

  const draw = () => {
    const names = Object.keys(state.shelves);
    const files = state.shelves[state.activeShelf] || [];
    root.innerHTML = `
      <div class="between" style="margin-bottom:8px">
        <div class="row">
          ${names.map((n) => `<button class="${n === state.activeShelf ? 'btn-primary' : 'btn-ghost'}" data-sh="${escF(n)}">${escF(n)} (${state.shelves[n].length})</button>`).join('')}
          <button id="addShelfBtn" class="btn-ghost">+ Shelf</button>
        </div>
        <button id="pickShelfFiles" class="btn-primary">+ Park Files</button>
      </div>
      <div id="shelfDropZone" class="card" style="min-height:200px;border-style:dashed">
        <div class="card-label">Drop files here or drag parked files out into Explorer / Slack / Email</div>
        ${
          files.length
            ? files
                .map(
                  (fp, i) => `
              <div class="list-item between" draggable="true" data-drag="${i}" style="cursor:grab">
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">📄 ${escF(fp)}</span>
                <button class="btn-ghost" data-rm="${i}">✕</button>
              </div>`
                )
                .join('')
            : '<div style="color:#64748b;font-size:12px;margin-top:24px;text-align:center">Shelf is empty. Drag files onto the notch or click "+ Park Files".</div>'
        }
      </div>
    `;
    root.querySelectorAll('[data-sh]').forEach((b) => {
      b.onclick = () => { state.activeShelf = b.dataset.sh; draw(); };
    });
    root.querySelector('#addShelfBtn').onclick = () => {
      const n = `Shelf ${names.length + 1}`;
      state.shelves[n] = [];
      state.activeShelf = n;
      draw();
    };
    root.querySelector('#pickShelfFiles').onclick = async () => {
      const picked = await window.notchAPI.pickFiles({ filters: [{ name: 'All Files', extensions: ['*'] }] });
      state.shelves[state.activeShelf].push(...picked);
      draw();
    };
    const dz = root.querySelector('#shelfDropZone');
    dz.ondragover = (e) => e.preventDefault();
    dz.ondrop = (e) => {
      e.preventDefault();
      for (const f of e.dataTransfer.files) {
        const p = window.notchAPI.getFilePath(f);
        if (p) state.shelves[state.activeShelf].push(p);
      }
      draw();
    };
    root.querySelectorAll('[data-drag]').forEach((row) => {
      row.ondragstart = (e) => {
        e.preventDefault();
        window.notchAPI.startFileDrag(files[Number(row.dataset.drag)]);
      };
    });
    root.querySelectorAll('[data-rm]').forEach((b) => {
      b.onclick = () => {
        files.splice(Number(b.dataset.rm), 1);
        draw();
      };
    });
  };
  draw();
};

window.NotchTools.converter = (root) => {
  let queue = [];
  let outputDir = '';
  let lastResults = [];

  const draw = () => {
    root.innerHTML = `
      <div class="card" style="margin-bottom:10px">
        <div class="row" style="flex-wrap:wrap">
          <button id="convPickBtn" class="btn-primary">+ Add Images</button>
          <select id="convFmt">
            <option value="jpg">JPG</option>
            <option value="png">PNG</option>
            <option value="pdf">PDF</option>
            <option value="ico">ICO (256px)</option>
          </select>
          <input id="convWidth" type="number" placeholder="Max width (px)" style="width:130px" />
          <input id="convTargetKb" type="number" placeholder="Target KB (optional)" style="width:150px" />
          <button id="convDirBtn" class="btn-ghost">${outputDir ? 'Folder chosen' : 'Output Folder'}</button>
          <button id="convRunBtn" class="btn-primary" style="margin-left:auto">Convert (${queue.length})</button>
        </div>
      </div>
      <div class="card">
        <div class="card-label">Offline Sharp Queue & Results</div>
        ${queue.map((f) => `<div class="list-item">🖼 ${escF(f)}</div>`).join('')}
        ${lastResults
          .map(
            (r) =>
              `<div class="list-item" style="border-color:#34d399">✅ ${escF(r.outputPath)} — Saved ${(
                r.savedBytes / 1024
              ).toFixed(1)} KB</div>`
          )
          .join('')}
      </div>
    `;
    root.querySelector('#convPickBtn').onclick = async () => {
      const files = await window.notchAPI.pickFiles();
      queue.push(...files);
      draw();
    };
    root.querySelector('#convDirBtn').onclick = async () => {
      const dir = await window.notchAPI.pickDirectory();
      if (dir) outputDir = dir;
      draw();
    };
    root.querySelector('#convRunBtn').onclick = async () => {
      if (!queue.length) return;
      try {
        lastResults = await window.notchAPI.convertFiles({
          files: queue,
          format: root.querySelector('#convFmt').value,
          maxWidth: root.querySelector('#convWidth').value || null,
          targetKb: root.querySelector('#convTargetKb').value || null,
          outputDir: outputDir || null,
        });
        queue = [];
        draw();
      } catch (err) {
        alert(err.message);
      }
    };
  };
  draw();
};
