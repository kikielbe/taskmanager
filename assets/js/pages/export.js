'use strict';

const Export = (() => {
  async function render() {
    const today = new Date().toISOString().split('T')[0];
    const from  = today.substring(0,7)+'-01';

    UI.setContent(`<div class="page-enter" id="exportPage">
      <div class="mb-4">
        <h4 class="fw-800 mb-1">Export Data</h4>
        <p class="text-muted mb-0 fs-13">Download data task dan problem dalam format Excel atau CSV</p>
      </div>

      <!-- Date Range -->
      <div class="card mb-4">
        <div class="card-header"><h6 class="card-title"><i class="fa-solid fa-calendar-range me-2 text-accent"></i>Rentang Tanggal</h6></div>
        <div class="card-body">
          <div class="row g-3 align-items-end">
            <div class="col-md-4">
              <label class="form-label">Dari Tanggal</label>
              <input type="date" id="expFrom" class="form-control" value="${from}">
            </div>
            <div class="col-md-4">
              <label class="form-label">Sampai Tanggal</label>
              <input type="date" id="expTo" class="form-control" value="${today}">
            </div>
            <div class="col-md-4">
              <div class="d-flex gap-2 flex-wrap">
                <button class="btn btn-sm btn-outline-secondary" onclick="Export.setRange('week')">Minggu ini</button>
                <button class="btn btn-sm btn-outline-secondary" onclick="Export.setRange('month')">Bulan ini</button>
                <button class="btn btn-sm btn-outline-secondary" onclick="Export.setRange('all')">Semua</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Export Cards -->
      <div class="row g-3">
        <div class="col-md-6">
          <div class="card h-100">
            <div class="card-header">
              <h6 class="card-title"><i class="fa-solid fa-list-check me-2" style="color:#6366f1"></i>Tasks</h6>
            </div>
            <div class="card-body">
              <p class="text-muted fs-13 mb-3">Export semua task beserta informasi kategori, prioritas, status, PIC, dan progress subtask.</p>
              <div class="d-flex gap-2 flex-wrap">
                <button class="btn btn-success" onclick="Export.doExport('tasks','excel')">
                  <i class="fa-solid fa-file-excel me-2"></i>Download Excel (.xls)
                </button>
                <button class="btn btn-outline-primary" onclick="Export.doExport('tasks','csv')">
                  <i class="fa-solid fa-file-csv me-2"></i>Download CSV
                </button>
              </div>
            </div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="card h-100">
            <div class="card-header">
              <h6 class="card-title"><i class="fa-solid fa-triangle-exclamation me-2" style="color:#f59e0b"></i>Problems</h6>
            </div>
            <div class="card-body">
              <p class="text-muted fs-13 mb-3">Export semua problem beserta tindak lanjut, catatan solusi, dan status penyelesaian.</p>
              <div class="d-flex gap-2 flex-wrap">
                <button class="btn btn-warning" onclick="Export.doExport('problems','excel')">
                  <i class="fa-solid fa-file-excel me-2"></i>Download Excel (.xls)
                </button>
                <button class="btn btn-outline-secondary" onclick="Export.doExport('problems','csv')">
                  <i class="fa-solid fa-file-csv me-2"></i>Download CSV
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Info -->
      <div class="mt-4 p-3 rounded fs-13 text-muted" style="background:var(--bg-surface-2);border:1px solid var(--border)">
        <i class="fa-solid fa-circle-info me-2 text-accent"></i>
        File Excel dapat dibuka di Microsoft Excel, Google Sheets, atau LibreOffice Calc.
        Gunakan filter tanggal untuk membatasi data yang di-export.
      </div>
    </div>`);
  }

  function setRange(type) {
    const now   = new Date();
    const today = now.toISOString().split('T')[0];
    let from    = today;

    if (type==='week') {
      const d = new Date(now);
      d.setDate(d.getDate() - d.getDay() + 1);
      from = d.toISOString().split('T')[0];
    } else if (type==='month') {
      from = today.substring(0,7)+'-01';
    } else if (type==='all') {
      from = '2020-01-01';
    }

    const fromEl = document.getElementById('expFrom');
    const toEl   = document.getElementById('expTo');
    if (fromEl) fromEl.value = from;
    if (toEl)   toEl.value   = today;
  }

  function doExport(type, format) {
    const from = document.getElementById('expFrom')?.value||'';
    const to   = document.getElementById('expTo')?.value||'';
    const base = (window.AppConfig&&AppConfig.baseUrl)||'';
    const url  = `${base}/api/export.php?action=${type}&format=${format}&from=${from}&to=${to}`;

    UI.toast(`Mempersiapkan export ${type}...`,'info');
    window.open(url,'_blank');
  }

  return { render, setRange, doExport };
})();
