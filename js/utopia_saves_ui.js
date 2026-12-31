(function () {
  'use strict';

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  let currentSaveName = '';

  function api() {
    return window.__UTOPIA_API__ || {};
  }

  function enterFullscreen() {
    const el = document.documentElement;
    try {
      const fn = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
      if (fn && !document.fullscreenElement && !document.webkitFullscreenElement) {
        const res = fn.call(el);
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch (_) {}
  }

  function toggleFullscreen() {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
      } else {
        enterFullscreen();
      }
    } catch (_) {}
  }

  function captureThumbnail() {
    const src = document.getElementById('map');
    if (!src || !src.width || !src.height) return '';
    try {
      const c = document.createElement('canvas');
      c.width = 320;
      c.height = 186;
      const g = c.getContext('2d');
      g.drawImage(src, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.72);
    } catch (_) {
      return '';
    }
  }

  function injectStyles() {
    if (document.getElementById('utopia-saves-ui-css')) return;
    const st = document.createElement('style');
    st.id = 'utopia-saves-ui-css';
    st.textContent = `
      #utopia-start-splash {
        position: fixed; inset: 0; z-index: 12000;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        background: radial-gradient(circle at center, rgba(12, 42, 74, 0.72), rgba(4, 14, 28, 0.90));
        backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
        color: #f8fafc; text-align: center; cursor: pointer; padding: 24px;
        transition: opacity 0.4s ease;
      }
      #utopia-start-splash.hidden { opacity: 0; pointer-events: none; }
      #utopia-start-splash h1 { font-size: clamp(28px, 5vw, 48px); color: #7dd3fc; letter-spacing: 0.08em; margin-bottom: 10px; text-shadow: 0 4px 18px rgba(0,0,0,0.6); }
      #utopia-start-splash .credit { font-size: clamp(13px, 2vw, 17px); color: #fde68a; margin-bottom: 26px; }
      #utopia-start-splash .cta {
        padding: 14px 28px; border-radius: 999px; font-size: 15px; font-weight: 800;
        background: linear-gradient(135deg, #0284c7, #16a34a); color: #fff;
        border: 1.5px solid rgba(186, 230, 253, 0.7); box-shadow: 0 10px 30px rgba(0,0,0,0.45);
      }
      #utopia-start-splash .hint { margin-top: 12px; font-size: 12px; color: #cbd5e1; }

      #utopia-saves-overlay {
        position: fixed; inset: 0; z-index: 10500; display: none;
        align-items: center; justify-content: center; padding: 16px;
        background: rgba(3, 12, 22, 0.78); backdrop-filter: blur(5px);
      }
      #utopia-saves-overlay.open { display: flex; }
      #utopia-saves-card {
        width: min(980px, 96vw); max-height: 90vh; display: flex; flex-direction: column;
        background: #0c1f33; border: 1.5px solid #38bdf8; border-radius: 12px;
        box-shadow: 0 20px 50px rgba(0,0,0,0.6); overflow: hidden; color: #f8fafc;
      }
      .saves-head {
        display: flex; align-items: center; justify-content: space-between;
        padding: 12px 18px; background: #0f2942; border-bottom: 1px solid #1e3f66;
      }
      .saves-body { padding: 16px 18px; overflow-y: auto; flex: 1; }
      .save-form-box {
        display: grid; grid-template-columns: 220px 1fr; gap: 16px; align-items: center;
        background: rgba(15, 36, 58, 0.7); border: 1px solid #1e3f66; border-radius: 10px;
        padding: 12px; margin-bottom: 16px;
      }
      @media (max-width: 640px) { .save-form-box { grid-template-columns: 1fr; } }
      .save-preview-img { width: 100%; border-radius: 8px; border: 1px solid #38bdf8; display: block; }
      .save-input-row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
      .save-input-row input {
        flex: 1; min-width: 180px; background: #071625; color: #f8fafc;
        border: 1.5px solid #3b6998; border-radius: 6px; padding: 8px 10px; font-size: 14px; font-weight: 600;
      }
      .saves-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px;
      }
      .save-slot {
        background: #102840; border: 1px solid #264b75; border-radius: 10px;
        overflow: hidden; display: flex; flex-direction: column; transition: border-color 0.15s;
      }
      .save-slot:hover { border-color: #7dd3fc; }
      .save-slot img { width: 100%; height: 140px; object-fit: cover; background: #071625; display: block; }
      .save-slot-info { padding: 10px 12px; flex: 1; display: flex; flex-direction: column; gap: 4px; font-size: 12px; }
      .save-slot-name { font-size: 14px; font-weight: 800; color: #fde047; }
      .save-slot-meta { color: #cbd5e1; font-size: 11px; }
      .save-slot-date { color: #94a3b8; font-size: 10.5px; }
      .save-slot-actions { display: flex; gap: 6px; margin-top: 8px; }
      .save-slot-actions button { flex: 1; padding: 6px 8px; font-size: 12px; }
      .btn-danger { background: #7f1d1d !important; border-color: #ef4444 !important; }
      .btn-danger:hover { background: #991b1b !important; }
    `;
    document.head.appendChild(st);
  }

  function buildSplash() {
    if (document.getElementById('utopia-start-splash')) return;
    const sp = document.createElement('div');
    sp.id = 'utopia-start-splash';
    sp.innerHTML = `
      <h1>🏝️ UTOPIA</h1>
      <div class="credit">Mario Lavignasse 2026 &nbsp;•&nbsp; Based on the 1982 Mattel Intellivision game Utopia</div>
      <div class="cta">▶ Tap or Click Anywhere to Start</div>
      <div class="hint">Enables Full Screen &amp; Audio automatically</div>
    `;
    sp.addEventListener('click', () => {
      try { api().unlockAudio?.(); } catch (_) {}
      enterFullscreen();
      sp.classList.add('hidden');
      setTimeout(() => sp.remove(), 450);
      try { api().sfx?.('select'); } catch (_) {}
    }, { once: true });
    document.body.appendChild(sp);
  }

  function addFullscreenButton() {
    const bar = document.querySelector('.hud-actions');
    if (!bar || document.getElementById('btn-fullscreen')) return;
    const btn = document.createElement('button');
    btn.id = 'btn-fullscreen';
    btn.title = 'Toggle Full Screen';
    btn.textContent = '⛶';
    btn.addEventListener('click', toggleFullscreen);
    bar.appendChild(btn);
  }

  function ensureModal() {
    let ov = document.getElementById('utopia-saves-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'utopia-saves-overlay';
      ov.innerHTML = `
        <div id="utopia-saves-card">
          <div class="saves-head">
            <strong id="saves-modal-title">💾 Saved Games (SQLite)</strong>
            <button id="btn-close-saves-modal" type="button">✕ Close</button>
          </div>
          <div class="saves-body" id="saves-modal-body"></div>
        </div>
      `;
      ov.addEventListener('click', (e) => {
        if (e.target === ov || e.target.id === 'btn-close-saves-modal') {
          ov.classList.remove('open');
        }
      });
      document.body.appendChild(ov);
    }
    return ov;
  }

  const LOCAL_SAVES_KEY = 'utopia_local_saves_v1';
  let backendMode = null; // 'api' | 'local'

  async function detectBackend() {
    if (backendMode) return backendMode;
    const h = (typeof location !== 'undefined' && location.hostname) || '';
    const proto = (typeof location !== 'undefined' && location.protocol) || '';
    if (proto === 'file:' || proto === 'tauri:' || h === 'tauri.localhost' || h.endsWith('.github.io') || Boolean(window.__TAURI_INTERNALS__)) {
      backendMode = 'local';
      return 'local';
    }
    try {
      const res = await fetch('/api/saves', { cache: 'no-store' });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (res.ok && ct.includes('application/json')) {
        backendMode = 'api';
        return 'api';
      }
    } catch (_) {}
    backendMode = 'local';
    return 'local';
  }

  function readLocalSaves() {
    try {
      const raw = localStorage.getItem(LOCAL_SAVES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeLocalSaves(list) {
    localStorage.setItem(LOCAL_SAVES_KEY, JSON.stringify(list));
  }

  async function fetchSaves() {
    const mode = await detectBackend();
    if (mode === 'api') {
      const res = await fetch('/api/saves', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load saves');
      const data = await res.json();
      return Array.isArray(data.saves) ? data.saves : [];
    }
    return readLocalSaves().sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')));
  }

  async function doSave(name, thumb) {
    const a = api();
    const state = a.getState ? a.getState() : window.__UTOPIA_STATE__;
    const settings = a.getSettings ? a.getSettings() : window.__UTOPIA_SETTINGS__;
    const cleanState = Object.assign({}, state);
    Object.keys(cleanState).forEach(k => {
      if (k.startsWith('_') && k !== '_lastAirRaid' && k !== '_defenseStats') delete cleanState[k];
    });
    const mode = await detectBackend();
    if (mode === 'api') {
      const res = await fetch('/api/saves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, state: cleanState, settings, thumbnail: thumb })
      });
      if (!res.ok) throw new Error('Save failed');
      currentSaveName = name;
      a.addPopup?.(600, 145, `💾 Saved "${name}" to SQLite`);
      a.sfx?.('save');
      return;
    }
    const list = readLocalSaves();
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const existingIdx = list.findIndex(s => s && s.name === name);
    const entry = {
      id: existingIdx >= 0 ? list[existingIdx].id : ('local-' + Date.now()),
      name,
      state: cleanState,
      settings,
      thumbnail: thumb || '',
      year: Number(cleanState.year) || 1,
      turn: Number(cleanState.turn) || 1,
      gold: Math.round(Number(cleanState.gold) || 0),
      pop: Math.round(Number(cleanState.pop) || 0),
      updated_at: now
    };
    if (existingIdx >= 0) list[existingIdx] = entry;
    else list.unshift(entry);
    writeLocalSaves(list);
    currentSaveName = name;
    a.addPopup?.(600, 145, `💾 Saved "${name}" (Browser Storage)`);
    a.sfx?.('save');
  }

  async function doLoad(id) {
    const mode = await detectBackend();
    let data = null;
    if (mode === 'api') {
      const res = await fetch(`/api/saves/${id}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Load failed');
      data = await res.json();
    } else {
      data = readLocalSaves().find(s => String(s.id) === String(id)) || null;
      if (!data) throw new Error('Save not found in browser storage');
    }
    const a = api();
    if (data.settings && a.setSettings) a.setSettings(data.settings);
    if (data.state && a.applyState) a.applyState(data.state);
    currentSaveName = data.name || '';
    a.addPopup?.(600, 145, `📂 Loaded "${currentSaveName}"`);
    a.sfx?.('load');
  }

  async function doDelete(id) {
    const mode = await detectBackend();
    if (mode === 'api') {
      await fetch(`/api/saves/${id}`, { method: 'DELETE' });
      return;
    }
    writeLocalSaves(readLocalSaves().filter(s => String(s.id) !== String(id)));
  }

  async function openSavesModal(mode) {
    const ov = ensureModal();
    const titleEl = document.getElementById('saves-modal-title');
    const bodyEl = document.getElementById('saves-modal-body');
    const storageMode = await detectBackend();
    const backendLabel = storageMode === 'api' ? 'SQLite' : 'Browser Storage';
    titleEl.textContent = mode === 'save'
      ? `💾 Save Game (${backendLabel})`
      : `📂 Load Game (${backendLabel})`;
    bodyEl.innerHTML = `<div style="padding:20px;color:#93c5fd;">Loading saves from ${backendLabel}...</div>`;
    ov.classList.add('open');

    const thumb = mode === 'save' ? captureThumbnail() : '';
    let saves = [];
    try {
      saves = await fetchSaves();
    } catch (e) {
      bodyEl.innerHTML = `<div style="color:#fca5a5;padding:12px;">⚠️ Could not load saves from ${backendLabel}: ${e.message}</div>`;
      return;
    }

    const st = (api().getState ? api().getState() : window.__UTOPIA_STATE__) || {};
    const mName = MONTHS[Math.min(11, Math.max(0, (Number(st.turn) || 1) - 1))];
    const defaultName = currentSaveName || `Island Y${String(st.year || 1).padStart(4, '0')} ${mName}`;

    let html = '';
    if (mode === 'save') {
      html += `
        <div class="save-form-box">
          ${thumb ? `<img class="save-preview-img" src="${thumb}" alt="Current island preview" />` : `<div class="save-preview-img" style="display:flex;align-items:center;justify-content:center;background:#071625;color:#64748b;font-size:12px;">Preview</div>`}
          <div>
            <div style="font-weight:700;color:#7dd3fc;margin-bottom:4px;">Save Current Island (Type a new name to Save As)</div>
            <div style="font-size:12px;color:#cbd5e1;">Y${String(st.year || 1).padStart(4, '0')} ${mName} • 💰 $${Math.round(Number(st.gold) || 0).toLocaleString()} • 👥 ${(Number(st.pop) || 0).toLocaleString()}</div>
            <div class="save-input-row">
              <input id="utopia-save-name-input" type="text" value="${defaultName.replace(/"/g, '&quot;')}" placeholder="Enter save name..." maxlength="80" />
              <button id="utopia-confirm-save-btn" class="active" type="button">💾 Save</button>
            </div>
          </div>
        </div>
        <div style="font-size:11px;text-transform:uppercase;color:#93c5fd;margin-bottom:8px;font-weight:700;">Existing Saves — ${backendLabel} (Click "Use Name" to overwrite)</div>
      `;
    }

    if (saves.length === 0) {
      html += `<div style="padding:18px;text-align:center;color:#94a3b8;border:1px dashed #334155;border-radius:10px;">No saved games in ${backendLabel} yet.</div>`;
    } else {
      html += '<div class="saves-grid">';
      for (const s of saves) {
        const sm = MONTHS[Math.min(11, Math.max(0, (Number(s.turn) || 1) - 1))];
        const safeName = String(s.name || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        html += `
          <div class="save-slot" data-id="${s.id}" data-name="${String(s.name || '').replace(/"/g, '&quot;')}">
            ${s.thumbnail ? `<img src="${s.thumbnail}" alt="Save thumbnail" />` : `<div style="height:140px;display:flex;align-items:center;justify-content:center;background:#071625;color:#475569;">No Preview</div>`}
            <div class="save-slot-info">
              <div class="save-slot-name">${safeName}</div>
              <div class="save-slot-meta">Y${String(s.year || 1).padStart(4, '0')} ${sm} • 💰 $${Number(s.gold || 0).toLocaleString()} • 👥 ${Number(s.pop || 0).toLocaleString()}</div>
              <div class="save-slot-date">Saved: ${s.updated_at || ''}</div>
              <div class="save-slot-actions">
                ${mode === 'save'
                  ? `<button type="button" class="btn-pick-name">✏️ Use Name</button>`
                  : `<button type="button" class="btn-load-slot active">📂 Load</button>`}
                <button type="button" class="btn-delete-slot btn-danger">🗑️</button>
              </div>
            </div>
          </div>
        `;
      }
      html += '</div>';
    }

    bodyEl.innerHTML = html;

    if (mode === 'save') {
      const inp = document.getElementById('utopia-save-name-input');
      document.getElementById('utopia-confirm-save-btn')?.addEventListener('click', async () => {
        const nm = (inp?.value || '').trim();
        if (!nm) return;
        await doSave(nm, thumb);
        ov.classList.remove('open');
      });
      bodyEl.querySelectorAll('.btn-pick-name').forEach(btn => {
        btn.addEventListener('click', () => {
          const slot = btn.closest('.save-slot');
          if (inp && slot) {
            inp.value = slot.dataset.name || '';
            inp.focus();
          }
        });
      });
    } else {
      bodyEl.querySelectorAll('.btn-load-slot').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.closest('.save-slot')?.dataset.id;
          if (!id) return;
          await doLoad(id);
          ov.classList.remove('open');
        });
      });
    }

    bodyEl.querySelectorAll('.btn-delete-slot').forEach(btn => {
      btn.addEventListener('click', async () => {
        const slot = btn.closest('.save-slot');
        const id = slot?.dataset.id;
        const nm = slot?.dataset.name || 'this save';
        if (!id || !confirm(`Delete saved game "${nm}"?`)) return;
        await doDelete(id);
        openSavesModal(mode);
      });
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    injectStyles();
    buildSplash();
    addFullscreenButton();

    document.addEventListener('click', (e) => {
      const saveBtn = e.target?.closest?.('#btn-save');
      if (saveBtn) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openSavesModal('save');
        return;
      }
      const loadBtn = e.target?.closest?.('#btn-load');
      if (loadBtn) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openSavesModal('load');
      }
    }, true);
  });
})();
