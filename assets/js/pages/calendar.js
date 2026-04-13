'use strict';

const Calendar = (() => {
  let cal = null;

  async function render() {
    UI.setContent(`<div class="page-enter" id="calendarPage">
      <div class="d-flex align-items-center justify-content-between mb-4">
        <div>
          <h4 class="fw-800 mb-1">Kalender</h4>
          <p class="text-muted mb-0 fs-13">Jadwal task berdasarkan tanggal</p>
        </div>
        <button class="btn btn-accent" onclick="App.navigate('tasks',{openModal:true})">
          <i class="fa-solid fa-plus me-2"></i>Tambah Task
        </button>
      </div>
      <div class="card mb-3">
        <div class="card-body py-2">
          <div class="d-flex gap-2 align-items-center flex-wrap">
            <span class="text-muted fs-13 me-1">Tampilan:</span>
            <button class="btn btn-sm btn-accent"            onclick="Calendar.setView('dayGridMonth')">Bulanan</button>
            <button class="btn btn-sm btn-outline-secondary" onclick="Calendar.setView('timeGridWeek')">Mingguan</button>
            <button class="btn btn-sm btn-outline-secondary" onclick="Calendar.setView('timeGridDay')">Harian</button>
            <button class="btn btn-sm btn-outline-secondary" onclick="Calendar.setView('listWeek')">List</button>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body p-3">
          <div id="fcWrap"></div>
        </div>
      </div>
    </div>`);

    // Wait for DOM then init
    requestAnimationFrame(() => setTimeout(initCal, 80));
  }

  function initCal() {
    const el = document.getElementById('fcWrap');
    if (!el) return;
    if (!window.FullCalendar) {
      el.innerHTML = '<div class="alert alert-warning">FullCalendar belum dimuat. Cek koneksi internet.</div>';
      return;
    }

    if (cal) { try { cal.destroy(); } catch(e){} cal = null; }

    cal = new FullCalendar.Calendar(el, {
      initialView:    'dayGridMonth',
      locale:         'id',
      height:         'auto',
      firstDay:       1,
      headerToolbar: {
        left:   'prev,next today',
        center: 'title',
        right:  '',
      },
      buttonText: { today:'Hari Ini', month:'Bulan', week:'Minggu', day:'Hari', list:'List' },

      events: async (info, successCb, failureCb) => {
        try {
          const from = info.startStr.split('T')[0];
          const to   = info.endStr.split('T')[0];
          const res  = await API.get('calendar','events',{from,to});
          if (res.success) successCb(res.data);
          else failureCb(res.message);
        } catch(e) { failureCb(e); }
      },

      eventClick(info) {
        const p = info.event.extendedProps;
        if (p.taskId) App.navigate('tasks',{taskId:p.taskId});
      },

      eventDidMount(info) {
        const p = info.event.extendedProps;
        const tipText = p.type==='subtask'
          ? `Subtask dari: ${p.parentTitle||''}`
          : `Status: ${p.status||''} | Prioritas: ${p.priority||''}`;
        info.el.title = tipText;
        if (p.isOverdue) info.el.style.opacity = '0.75';
      },

      dayCellClassNames(arg) {
        const today = new Date(); today.setHours(0,0,0,0);
        return arg.date.getTime() === today.getTime() ? ['fc-day-today-custom'] : [];
      },
    });

    cal.render();
  }

  function setView(view) {
    if (cal) cal.changeView(view);
  }

  return { render, setView };
})();
