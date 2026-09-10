// ─── FICHA ACADÉMICA — App Logic ─────────────────────────────────────────────

const STORAGE_KEY = 'fichaAcademica_v1'; // fallback localStorage
const IDB_NAME = 'fichaAcademicaDB';
const IDB_STORE = 'fileHandles';
const IDB_KEY = 'stateFileHandle';
const REPO_STATE_FILE = 'ficha_state.json';
// Conserva datos heredados que ya existan en respaldos, sin exponer la función eliminada.
let legacyEvents = [];

// ── Sync state (UI indicator) ─────────────────────────────────────────────────
let syncFileHandle = null; // FileSystemFileHandle if connected
let syncStatus = 'disconnected'; // 'disconnected' | 'synced' | 'saving' | 'error'

function setSyncStatus(status, msg) {
  syncStatus = status;
  const el = document.getElementById('syncIndicator');
  if (!el) return;
  const icons = { disconnected: '☁️', synced: '✅', saving: '⏳', error: '❌' };
  const labels = {
    disconnected: 'Sin sincronización',
    synced: msg || 'Sincronizado con OneDrive',
    saving: 'Guardando...',
    error: msg || 'Error al guardar',
  };
  el.className = `sync-indicator sync-${status}`;
  el.innerHTML = `${icons[status]} <span>${labels[status]}</span>`;
}

// ── IndexedDB: persist file handle across page refreshes ─────────────────────
function openIDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = e => e.target.result.createObjectStore(IDB_STORE);
    req.onsuccess = e => resolve(e.target.result);
    req.onerror = e => reject(e.target.error);
  });
}
async function idbGet(key) {
  const db = await openIDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(key);
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}
async function idbSet(key, value) {
  const db = await openIDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(value, key);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}
async function idbDel(key) {
  const db = await openIDB();
  const tx = db.transaction(IDB_STORE, 'readwrite');
  tx.objectStore(IDB_STORE).delete(key);
}

// ── State serialization ───────────────────────────────────────────────────────
function serializeState() {
  return JSON.stringify({
    subjects: subjects.map(s => ({ id: s.id, status: s.status, nota: s.nota })),
    events: legacyEvents,
  }, null, 2);
}
function applyState(json) {
  try {
    const state = JSON.parse(json);
    // Support both old array format and new object format
    const subjectData = Array.isArray(state) ? state : (state.subjects || []);
    subjectData.forEach(saved => {
      const s = subjects.find(x => x.id === saved.id);
      if (s) { s.status = saved.status; s.nota = saved.nota ?? null; }
    });
    if (!Array.isArray(state) && Array.isArray(state.events)) legacyEvents = state.events;
  } catch (e) { console.warn('Estado inválido:', e); }
}

// ── File System Access API ────────────────────────────────────────────────────
async function saveStateToFile() {
  if (!syncFileHandle) { saveStateLocalStorage(); return; }
  try {
    setSyncStatus('saving');
    const writable = await syncFileHandle.createWritable();
    await writable.write(serializeState());
    await writable.close();
    setSyncStatus('synced');
  } catch (e) {
    console.error('Error guardando archivo:', e);
    setSyncStatus('error', 'Error al escribir el archivo');
    saveStateLocalStorage();
  }
}

async function loadStateFromFile() {
  if (!syncFileHandle) return false;
  try {
    const file = await syncFileHandle.getFile();
    const text = await file.text();
    applyState(text);
    return true;
  } catch (e) {
    console.warn('No se pudo leer el archivo:', e);
    return false;
  }
}

// ── Connect / disconnect file ─────────────────────────────────────────────────
async function connectFile(createNew = false) {
  if (!('showOpenFilePicker' in window)) {
    alert('Tu navegador no soporta la File System Access API.\nUsá Chrome o Edge para sincronización automática.');
    return;
  }
  try {
    let handle;
    if (createNew) {
      handle = await window.showSaveFilePicker({
        suggestedName: 'ficha_state.json',
        types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }],
      });
      // Write initial state
      const writable = await handle.createWritable();
      await writable.write(serializeState());
      await writable.close();
    } else {
      [handle] = await window.showOpenFilePicker({
        types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }],
      });
      // Load existing state
      const file = await handle.getFile();
      const text = await file.text();
      applyState(text);
      renderCards();
    }
    syncFileHandle = handle;
    await idbSet(IDB_KEY, handle);
    setSyncStatus('synced');
    closeSyncModal();
  } catch (e) {
    if (e.name !== 'AbortError') {
      console.error(e);
      setSyncStatus('error', 'Error conectando archivo');
    }
  }
}

async function disconnectFile() {
  syncFileHandle = null;
  await idbDel(IDB_KEY);
  setSyncStatus('disconnected');
  closeSyncModal();
}

// ── Try restore saved file handle on load ─────────────────────────────────────
async function tryRestoreFileHandle() {
  try {
    const handle = await idbGet(IDB_KEY);
    if (!handle) return;
    // Request (or re-use) permission
    const perm = await handle.queryPermission({ mode: 'readwrite' });
    if (perm === 'granted') {
      syncFileHandle = handle;
      const ok = await loadStateFromFile();
      if (ok) setSyncStatus('synced');
    } else {
      const granted = await handle.requestPermission({ mode: 'readwrite' });
      if (granted === 'granted') {
        syncFileHandle = handle;
        const ok = await loadStateFromFile();
        if (ok) setSyncStatus('synced');
      }
    }
  } catch (e) {
    console.warn('No se pudo restaurar el handle:', e);
  }
}

// ── localStorage fallback ─────────────────────────────────────────────────────
function saveStateLocalStorage() {
  localStorage.setItem(STORAGE_KEY, serializeState());
}
function loadStateLocalStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) applyState(raw);
}

async function loadStateFromRepository() {
  try {
    const response = await fetch(new URL(REPO_STATE_FILE, document.baseURI), { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    applyState(await response.text());
    return true;
  } catch (e) {
    // file:// and a first local opening cannot fetch files; data.js/localStorage stay as safe fallbacks.
    console.info('No se pudo leer ficha_state.json desde el repositorio.', e);
    return false;
  }
}

// ── Unified save / load ───────────────────────────────────────────────────────
async function saveState() {
  saveStateLocalStorage();
  await saveStateToFile(); // also keeps the local copy when no file is connected
}
async function loadState() {
  const loadedFromRepository = await loadStateFromRepository();
  if (!loadedFromRepository) loadStateLocalStorage();
  await tryRestoreFileHandle(); // then try file (may override)
}

// ── Sync Modal ────────────────────────────────────────────────────────────────
function openSyncModal() {
  document.getElementById('syncModalOverlay').classList.add('open');
}
function closeSyncModal() {
  document.getElementById('syncModalOverlay').classList.remove('open');
}


// ── Validation helpers ────────────────────────────────────────────────────────
function getSubjectByCode(code) {
  return subjects.find(s => s.code === code);
}

function getRank(code) {
  const s = getSubjectByCode(code);
  return s ? (STATUS_RANK[s.status] ?? 0) : 0;
}

// Can ENROLL (Regular Inscripto or Regular)? → fuertes must be Aprobada/Promocionada (rank >= 3)
function canEnroll(subj) {
  return subj.fuertes.every(c => getRank(c) >= 3);
}

// Can APROBAR (Aprobada/Promocionada)? → debiles must be Regular+ (rank >= 2) AND fuertes Aprobada+ (rank >= 3)
function canAprobar(subj) {
  const debilesOk = subj.debiles.every(c => getRank(c) >= 2);
  const fuertesOk = subj.fuertes.every(c => getRank(c) >= 3);
  return debilesOk && fuertesOk;
}

// Can RENDIR (sit final exam while Regular)? → debiles must be Regular+ (rank >= 2)
// (fuertes ya fueron necesarias para cursarla, no las repetimos aquí)
function canRendir(subj) {
  return subj.debiles.every(c => getRank(c) >= 2);
}

function getMissingFuertes(subj) {
  return subj.fuertes.filter(c => getRank(c) < 3);
}

function getMissingDebiles(subj) {
  return subj.debiles.filter(c => getRank(c) < 2);
}

// Correlativas débiles pendientes para RENDIR (siendo Regular)
function getMissingDebilesRendir(subj) {
  return subj.debiles.filter(c => getRank(c) < 2);
}

// ── Urgencia para rendir: cuántas materias dependen de aprobar ésta ─────────────────────────
// - Correlativa fuerte (bloquea el cursado de otra) pesa más
// - Correlativa débil (bloquea solo el final de otra) pesa menos
function computeUrgency(subj) {
  const fuertesCount = subjects.filter(s => s.fuertes.includes(subj.code)).length; // peso 2
  const debilesCount = subjects.filter(s => s.debiles.includes(subj.code) && !s.fuertes.includes(subj.code)).length; // peso 1
  const score = fuertesCount * 2 + debilesCount;
  if (score >= 6) return { cls: 'diff-alta', label: 'Urgencia alta', score };
  if (score >= 3) return { cls: 'diff-media', label: 'Urgencia media', score };
  if (score >= 1) return { cls: 'diff-baja', label: 'Urgencia baja', score };
  return null; // no desbloquea nada
}

// ── Allowed next statuses ─────────────────────────────────────────────────────
function allowedStatuses(subj) {
  const allowed = [];
  for (const st of STATUSES) {
    const rank = STATUS_RANK[st];
    if (rank <= 1) { // No Inscripto, Regular Inscripto → check enroll
      if (rank === 0) { allowed.push(st); continue; }
      if (canEnroll(subj)) allowed.push(st);
    } else if (rank === 2) { // Regular → can be Regular if can enroll
      if (canEnroll(subj)) allowed.push(st);
    } else { // Aprobada, Promocionada → check both
      if (canAprobar(subj)) allowed.push(st);
    }
  }
  return allowed;
}

// ── Stats ─────────────────────────────────────────────────────────────────────
function computeStats() {
  const total = subjects.length;
  const aprobadas = subjects.filter(s => STATUS_RANK[s.status] >= 3);
  const count = aprobadas.length;
  const notas = aprobadas.filter(s => s.nota !== null && s.nota !== undefined);
  const prom = notas.length ? (notas.reduce((a, b) => a + b.nota, 0) / notas.length).toFixed(2) : '—';
  return { total, count, prom, pct: Math.round(count / total * 100) };
}

// ── Filter state ──────────────────────────────────────────────────────────────
let activeYearFilter = 'all';
let activeStatusFilter = null;
let searchQuery = '';

function filteredSubjects() {
  return subjects.filter(s => {
    const yearOk = activeYearFilter === 'all' || s.year === parseInt(activeYearFilter);
    const statusOk = !activeStatusFilter || s.status === activeStatusFilter;
    const q = searchQuery.toLowerCase();
    const searchOk = !q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q);
    return yearOk && statusOk && searchOk;
  });
}

// ── Rendering ─────────────────────────────────────────────────────────────────
const STATUS_META = {
  "Promocionada": { cls: 'promo', icon: '✨', label: 'Promocionada' },
  "Aprobada": { cls: 'aprobada', icon: '✅', label: 'Aprobada' },
  "Regular": { cls: 'regular', icon: '📘', label: 'Regular' },
  "Regular Inscripto": { cls: 'regInsc', icon: '📝', label: 'Regular Inscripto' },
  "No Inscripto": { cls: 'noInsc', icon: '⭕', label: 'No Inscripto' },
};

const DIFF_META = {
  "Baja": { cls: 'diff-baja', label: 'Baja' },
  "Media": { cls: 'diff-media', label: 'Media' },
  "Alta": { cls: 'diff-alta', label: 'Alta' },
};

function statusBadge(status) {
  const m = STATUS_META[status] || { cls: 'noInsc', icon: '⭕', label: status };
  return `<span class="badge ${m.cls}">${m.icon} ${m.label}</span>`;
}

function renderCards() {
  const list = filteredSubjects();
  const content = document.getElementById('mainContent');

  if (activeYearFilter === 'all' && !activeStatusFilter && !searchQuery) {
    // Group by year
    const years = [1, 2, 3, 4, 5];
    content.innerHTML = years.map(y => {
      const ySubs = subjects.filter(s => s.year === y);
      return `
        <section class="year-section">
          <div class="year-header">
            <span class="year-badge">${y}° Año</span>
            <span class="year-count">${ySubs.length} materias</span>
          </div>
          <div class="cards-grid">${ySubs.map(cardHTML).join('')}</div>
        </section>`;
    }).join('');
  } else {
    content.innerHTML = `<div class="cards-grid">${list.map(cardHTML).join('')}</div>`;
  }

  updateStats();

  content.querySelectorAll('.card').forEach(card => {
    card.addEventListener('click', () => openModal(parseInt(card.dataset.id)));
  });
}

function cardHTML(s) {
  const m = STATUS_META[s.status] || STATUS_META["No Inscripto"];
  const enrollOk = canEnroll(s);
  const blocked = !enrollOk && STATUS_RANK[s.status] < 2;
  // Solo mostrar urgencia en materias que ya se están cursando o aprobadas
  const showUrgency = STATUS_RANK[s.status] >= 2; // Regular, Aprobada, Promocionada
  const urgency = showUrgency ? computeUrgency(s) : null;

  const blockedChip = blocked ? `<span class="chip chip-block" title="Falta aprobar correlativas fuertes">🔒 Bloqueada</span>` : '';

  // Banner de "apta para rendir" — sólo para materias en estado Regular
  let rendirBanner = '';
  if (s.status === 'Regular') {
    const puedeRendir = canRendir(s);
    const faltanD = getMissingDebilesRendir(s);
    if (puedeRendir) {
      rendirBanner = `<div class="rendir-banner rendir-ok">🎯 Apta para rendir</div>`;
    } else {
      const faltaStr = faltanD.map(c => `<b>${c}</b>`).join(', ');
      rendirBanner = `<div class="rendir-banner rendir-no">⛔ No apta p/rendir · Falta: ${faltaStr}</div>`;
    }
  }

  return `
    <div class="card ${m.cls}-card ${blocked ? 'card-blocked' : ''}" data-id="${s.id}">
      <div class="card-top">
        <span class="card-code">${s.code}</span>
        ${urgency ? `<span class="chip ${urgency.cls}" title="Desbloquea ${urgency.score} dependencias">${urgency.label}</span>` : ''}
        ${s.prioridad ? `<span class="chip chip-priority">${s.prioridad}</span>` : ''}
      </div>
      <div class="card-name">${s.name}</div>
      ${rendirBanner}
      <div class="card-bottom">
        ${statusBadge(s.status)}
        ${s.nota !== null && s.nota !== undefined ? `<span class="card-nota">${s.nota}</span>` : ''}
        ${blockedChip}
      </div>
    </div>`;
}

function updateStats() {
  const st = computeStats();
  document.getElementById('headerStats').innerHTML = `
    <div class="stat"><span class="stat-val">${st.count}</span><span class="stat-lbl">Aprobadas</span></div>
    <div class="stat"><span class="stat-val">${st.total}</span><span class="stat-lbl">Total</span></div>
    <div class="stat"><span class="stat-val">${st.prom}</span><span class="stat-lbl">Promedio</span></div>
    <div class="stat"><span class="stat-val">${st.pct}%</span><span class="stat-lbl">Completado</span></div>`;
  const fill = document.getElementById('progressFill');
  const lbl = document.getElementById('progressLabel');
  fill.style.width = st.pct + '%';
  lbl.textContent = `${st.pct}% de la carrera completado`;
}

// ── Modal ─────────────────────────────────────────────────────────────────────
let currentSubjId = null;

function openModal(id) {
  currentSubjId = id;
  renderModal(id);
  document.getElementById('modalOverlay').classList.add('open');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
}

function renderModal(id) {
  const s = subjects.find(x => x.id === id);
  if (!s) return;

  const allowed = allowedStatuses(s);
  const missingF = getMissingFuertes(s);
  const missingD = getMissingDebiles(s);
  const m = STATUS_META[s.status] || STATUS_META["No Inscripto"];

  const statusOptions = STATUSES.map(st => {
    const isAllowed = allowed.includes(st);
    const isCurrent = st === s.status;
    return `<button class="status-opt ${STATUS_META[st]?.cls || ''}-card ${isCurrent ? 'current' : ''} ${!isAllowed && !isCurrent ? 'disabled-opt' : ''}"
      data-status="${st}" ${!isAllowed && !isCurrent ? 'title="No cumplís los requisitos para este estado"' : ''}>
      ${STATUS_META[st]?.icon || ''} ${st}
      ${isCurrent ? '<span class="current-tag">Actual</span>' : ''}
      ${!isAllowed && !isCurrent ? '<span class="lock-tag">🔒</span>' : ''}
    </button>`;
  }).join('');

  const missingFHTML = missingF.length ? `
    <div class="req-block req-block-fuertes">
      <h4>🔒 Correlativas Fuertes pendientes <span class="tip">(necesitás Aprobada/Promocionada para cursar)</span></h4>
      <div class="req-tags">${missingF.map(c => `<span class="req-tag missing-f">${c}</span>`).join('')}</div>
    </div>` : '';

  const missingDHTML = missingD.length ? `
    <div class="req-block req-block-debiles">
      <h4>⚠️ Correlativas Débiles pendientes <span class="tip">(necesitás Regular+ para aprobar)</span></h4>
      <div class="req-tags">${missingD.map(c => `<span class="req-tag missing-d">${c}</span>`).join('')}</div>
    </div>` : '';

  const metOkF = s.fuertes.filter(c => getRank(c) >= 3);
  const metOkD = s.debiles.filter(c => getRank(c) >= 2);
  const metHTML = (metOkF.length + metOkD.length) ? `
    <div class="req-block req-block-ok">
      <h4>✅ Correlativas cumplidas</h4>
      <div class="req-tags">
        ${metOkF.map(c => `<span class="req-tag ok-tag">${c} (F)</span>`).join('')}
        ${metOkD.map(c => `<span class="req-tag ok-tag">${c} (D)</span>`).join('')}
      </div>
    </div>` : '';

  // Note input
  const noteSection = `
    <div class="modal-nota">
      <label>📊 Nota final</label>
      <input type="number" id="notaInput" min="1" max="10" step="0.5"
        value="${s.nota ?? ''}" placeholder="—" class="nota-input"/>
    </div>`;

  // Bloque especial "¿Puedo rendir?" para materias Regular
  let rendirModalBlock = '';
  if (s.status === 'Regular') {
    const puedeRendir = canRendir(s);
    const faltanD = getMissingDebilesRendir(s);
    if (puedeRendir) {
      rendirModalBlock = `
        <div class="req-block req-block-rendir-ok">
          <h4>🎯 ¿Podés rendir el final? <span class="tip">Sí — todas las correlativas débiles están cumplidas</span></h4>
          ${s.debiles.length === 0 ? '<p class="tip">Esta materia no tiene correlativas débiles.</p>' : ''}
        </div>`;
    } else {
      rendirModalBlock = `
        <div class="req-block req-block-rendir-no">
          <h4>⛔ ¿Podés rendir el final? <span class="tip">No — te faltan correlativas débiles (Regular o mejor)</span></h4>
          <div class="req-tags">${faltanD.map(c => `<span class="req-tag missing-d">${c}</span>`).join('')}</div>
        </div>`;
    }
  }

  document.getElementById('modalContent').innerHTML = `
    <div class="modal-header">
      <div>
        <span class="modal-code">${s.code}</span>
        <h2 class="modal-title">${s.name}</h2>
        <div class="modal-meta">
          <span>📅 ${s.year}° Año</span>
          ${(() => { const u = computeUrgency(s); return u ? `<span class="chip ${u.cls}" title="Desbloquea ${u.score} dependencias">${u.label}</span>` : ''; })()}
          ${s.prioridad ? `<span class="chip chip-priority">⚡ Prioridad ${s.prioridad}</span>` : ''}
        </div>
      </div>
      <div class="modal-status-now">${statusBadge(s.status)}</div>
    </div>

    ${rendirModalBlock}
    ${missingFHTML}${missingDHTML}${metHTML}

    <div class="modal-section">
      <h3>🔄 Cambiar Estado</h3>
      <div class="status-opts">${statusOptions}</div>
    </div>

    ${noteSection}

    <button class="btn-save" id="saveBtn">💾 Guardar</button>`;

  document.getElementById('saveBtn').addEventListener('click', () => saveModal(id));

  // Highlight selected
  document.querySelectorAll('.status-opt').forEach(btn => {
    btn.addEventListener('click', function () {
      if (this.classList.contains('disabled-opt')) return;
      document.querySelectorAll('.status-opt').forEach(b => b.classList.remove('selected'));
      this.classList.add('selected');
    });
  });
}

async function saveModal(id) {
  const s = subjects.find(x => x.id === id);
  if (!s) return;

  const saveButton = document.getElementById('saveBtn');
  saveButton.disabled = true;
  saveButton.classList.add('is-saving');
  saveButton.textContent = 'Guardando cambios…';

  const selected = document.querySelector('.status-opt.selected');
  if (selected) {
    const newStatus = selected.dataset.status;
    s.status = newStatus;
  }

  const notaVal = document.getElementById('notaInput').value;
  s.nota = notaVal !== '' ? parseFloat(notaVal) : null;

  await saveState();
  saveButton.classList.remove('is-saving');
  saveButton.textContent = '✓ Cambios guardados';
  saveButton.classList.add('is-saved');
  await new Promise(resolve => setTimeout(resolve, 420));
  closeModal();
  renderCards();

  // Flash confirmation
  const card = document.querySelector(`[data-id="${id}"]`);
  if (card) {
    card.classList.add('card-saved');
    setTimeout(() => card.classList.remove('card-saved'), 700);
  }
}

// ── Filter buttons ────────────────────────────────────────────────────────────
function setupFilters() {
  document.querySelectorAll('[data-filter]').forEach(btn => {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      activeYearFilter = this.dataset.filter;
      renderCards();
    });
  });

  document.querySelectorAll('[data-status]').forEach(btn => {
    btn.addEventListener('click', function () {
      if (activeStatusFilter === this.dataset.status) {
        activeStatusFilter = null;
        document.querySelectorAll('[data-status]').forEach(b => b.classList.remove('active'));
      } else {
        document.querySelectorAll('[data-status]').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        activeStatusFilter = this.dataset.status;
      }
      renderCards();
    });
  });

  document.getElementById('searchInput').addEventListener('input', function () {
    searchQuery = this.value;
    renderCards();
  });

  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', function (e) {
    if (e.target === this) closeModal();
  });

  // Sync modal
  document.getElementById('syncModalOverlay').addEventListener('click', function (e) {
    if (e.target === this) closeSyncModal();
  });
  document.getElementById('syncModalClose').addEventListener('click', closeSyncModal);
  document.getElementById('btnConnectNew').addEventListener('click', () => connectFile(true));
  document.getElementById('btnConnectExisting').addEventListener('click', () => connectFile(false));
  document.getElementById('btnDisconnect').addEventListener('click', disconnectFile);
  document.getElementById('syncIndicator').addEventListener('click', openSyncModal);
}

// ── Init ──────────────────────────────────────────────────────────────────────
(async () => {
  await loadState();
  setupFilters();
  renderCards();
  setSyncStatus(syncStatus); // reflect initial state in UI
})();

