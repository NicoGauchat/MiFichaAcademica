// ─── CALENDARIO — Ficha Académica ────────────────────────────────────────────

// Events are stored on the global `calendarEvents` array (shared with app.js state)
// Each event: { id, title, type, subjectCode, date, time, notes }

const EV_TYPES = {
  tp:      { label:'Trabajo Práctico', icon:'📄', cls:'ev-tp' },
  parcial: { label:'Parcial',          icon:'📝', cls:'ev-parcial' },
  final:   { label:'Final',            icon:'🎯', cls:'ev-final' },
  tarea:   { label:'Tarea',            icon:'✏️',  cls:'ev-tarea' },
  otro:    { label:'Otro',             icon:'📌', cls:'ev-otro' },
};

const MONTHS_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
                   'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

let calYear  = new Date().getFullYear();
let calMonth = new Date().getMonth(); // 0-indexed
let editingEventId = null;
let selectedEvType = 'tp';

// ── Tab switching ─────────────────────────────────────────────────────────────
function setupTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      const tab = this.dataset.tab;
      document.getElementById('fichaView').style.display    = tab === 'ficha'    ? '' : 'none';
      document.getElementById('calendarView').style.display  = tab === 'calendar' ? '' : 'none';
      document.getElementById('progressWrap').style.display  = tab === 'ficha'    ? '' : 'none';
      if (tab === 'calendar') renderCalendar();
    });
  });
}

// ── Calendar render ───────────────────────────────────────────────────────────
function renderCalendar() {
  document.getElementById('calMonthTitle').textContent =
    `${MONTHS_ES[calMonth]} ${calYear}`;

  const grid = document.getElementById('calGrid');
  grid.innerHTML = '';

  const firstDay = new Date(calYear, calMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const today = new Date();

  // Blank cells before the 1st
  for (let i = 0; i < firstDay; i++) {
    const blank = document.createElement('div');
    blank.className = 'cal-cell cal-cell-empty';
    grid.appendChild(blank);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isToday = today.getFullYear()===calYear && today.getMonth()===calMonth && today.getDate()===d;

    const eventsOnDay = calendarEvents.filter(e => e.date === dateStr);

    const cell = document.createElement('div');
    cell.className = `cal-cell${isToday ? ' cal-today' : ''}`;
    cell.dataset.date = dateStr;

    const numEl = document.createElement('span');
    numEl.className = 'cal-day-num';
    numEl.textContent = d;
    cell.appendChild(numEl);

    // Event chips
    eventsOnDay.forEach(ev => {
      const t = EV_TYPES[ev.type] || EV_TYPES.otro;
      const chip = document.createElement('div');
      chip.className = `cal-ev-chip ${t.cls}`;
      chip.textContent = `${t.icon} ${ev.title}`;
      chip.addEventListener('click', e => { e.stopPropagation(); openEventModal(dateStr, ev.id); });
      cell.appendChild(chip);
    });

    // Click empty area → new event
    cell.addEventListener('click', () => openEventModal(dateStr, null));
    grid.appendChild(cell);
  }

  renderUpcoming();
}

// ── Upcoming events panel ─────────────────────────────────────────────────────
function renderUpcoming() {
  const today = new Date();
  today.setHours(0,0,0,0);
  const future = new Date(today); future.setDate(today.getDate() + 60);

  const upcoming = calendarEvents
    .filter(e => { const d = new Date(e.date + 'T00:00:00'); return d >= today && d <= future; })
    .sort((a, b) => a.date.localeCompare(b.date));

  const list = document.getElementById('upcomingList');
  if (!upcoming.length) {
    list.innerHTML = `<p class="up-empty">No hay eventos en los próximos 60 días</p>`;
    return;
  }

  list.innerHTML = upcoming.map(ev => {
    const t = EV_TYPES[ev.type] || EV_TYPES.otro;
    const d = new Date(ev.date + 'T00:00:00');
    const diff = Math.round((d - today) / 86400000);
    const diffLabel = diff === 0 ? 'Hoy' : diff === 1 ? 'Mañana' : `en ${diff} días`;
    const subj = ev.subjectCode ? subjects.find(s => s.code === ev.subjectCode) : null;
    return `
      <div class="up-item ${t.cls}-item" data-evid="${ev.id}">
        <div class="up-icon ${t.cls}">${t.icon}</div>
        <div class="up-body">
          <div class="up-title">${ev.title}</div>
          ${subj ? `<div class="up-sub">${subj.code} · ${subj.name}</div>` : ''}
          <div class="up-date">${formatDateES(ev.date)}${ev.time ? ' · ' + ev.time : ''} <span class="up-diff">${diffLabel}</span></div>
        </div>
      </div>`;
  }).join('');

  list.querySelectorAll('.up-item').forEach(el => {
    el.addEventListener('click', () => {
      const ev = calendarEvents.find(e => e.id === el.dataset.evid);
      if (ev) openEventModal(ev.date, ev.id);
    });
  });
}

function formatDateES(dateStr) {
  const [y,m,d] = dateStr.split('-');
  return `${parseInt(d)} de ${MONTHS_ES[parseInt(m)-1]} ${y}`;
}

// ── Event Modal ───────────────────────────────────────────────────────────────
function openEventModal(dateStr, eventId) {
  editingEventId = eventId;
  const isEdit = !!eventId;
  const ev = isEdit ? calendarEvents.find(e => e.id === eventId) : null;

  document.getElementById('eventModalTitle').textContent = isEdit ? 'Editar Evento' : `Nuevo Evento`;
  document.getElementById('evTitle').value   = ev?.title   || '';
  document.getElementById('evDate').value    = ev?.date    || dateStr;
  document.getElementById('evTime').value    = ev?.time    || '';
  document.getElementById('evNotes').value   = ev?.notes   || '';
  document.getElementById('evDeleteBtn').style.display = isEdit ? '' : 'none';

  // Subject dropdown — solo materias que se están cursando
  const cursando = subjects.filter(s =>
    s.status === 'Regular' || s.status === 'Regular Inscripto'
  );
  const sel = document.getElementById('evSubject');
  sel.innerHTML = `<option value="">— Sin materia —</option>` +
    cursando.map(s => `<option value="${s.code}" ${ev?.subjectCode===s.code?'selected':''}>${s.code} · ${s.name}</option>`).join('');
  // Si el evento guardado tiene una materia que ya no está en curso, la mostramos igual para no perder info
  if (ev?.subjectCode && !cursando.find(s => s.code === ev.subjectCode)) {
    const oldSubj = subjects.find(s => s.code === ev.subjectCode);
    if (oldSubj) {
      sel.innerHTML += `<option value="${oldSubj.code}" selected>${oldSubj.code} · ${oldSubj.name} (ya no cursada)</option>`;
    }
  }

  // Type buttons
  selectedEvType = ev?.type || 'tp';
  document.querySelectorAll('.ev-type-btn').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.type === selectedEvType);
  });

  document.getElementById('eventModalOverlay').classList.add('open');
}

function closeEventModal() {
  document.getElementById('eventModalOverlay').classList.remove('open');
  editingEventId = null;
}

function saveEvent() {
  const title = document.getElementById('evTitle').value.trim();
  if (!title) { document.getElementById('evTitle').focus(); return; }

  const evData = {
    id:          editingEventId || crypto.randomUUID(),
    title,
    type:        selectedEvType,
    subjectCode: document.getElementById('evSubject').value || null,
    date:        document.getElementById('evDate').value,
    time:        document.getElementById('evTime').value || null,
    notes:       document.getElementById('evNotes').value.trim() || null,
  };

  if (editingEventId) {
    const idx = calendarEvents.findIndex(e => e.id === editingEventId);
    if (idx !== -1) calendarEvents[idx] = evData;
  } else {
    calendarEvents.push(evData);
  }

  saveState();
  closeEventModal();
  renderCalendar();
}

function deleteEvent() {
  if (!editingEventId) return;
  const idx = calendarEvents.findIndex(e => e.id === editingEventId);
  if (idx !== -1) calendarEvents.splice(idx, 1);
  saveState();
  closeEventModal();
  renderCalendar();
}

// ── Nav buttons ───────────────────────────────────────────────────────────────
function setupCalendarControls() {
  document.getElementById('calPrev').addEventListener('click', () => {
    calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; }
    renderCalendar();
  });
  document.getElementById('calNext').addEventListener('click', () => {
    calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; }
    renderCalendar();
  });
  document.getElementById('calToday').addEventListener('click', () => {
    calYear = new Date().getFullYear(); calMonth = new Date().getMonth();
    renderCalendar();
  });

  // Event modal controls
  document.getElementById('eventModalClose').addEventListener('click', closeEventModal);
  document.getElementById('eventModalOverlay').addEventListener('click', e => {
    if (e.target === document.getElementById('eventModalOverlay')) closeEventModal();
  });
  document.getElementById('evSaveBtn').addEventListener('click', saveEvent);
  document.getElementById('evDeleteBtn').addEventListener('click', deleteEvent);

  // Type selector
  document.querySelectorAll('.ev-type-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      selectedEvType = this.dataset.type;
      document.querySelectorAll('.ev-type-btn').forEach(b => b.classList.remove('selected'));
      this.classList.add('selected');
    });
  });
}

// ── Init ──────────────────────────────────────────────────────────────────────
setupTabs();
setupCalendarControls();
