const Analytics = (() => {
  let charts = {};

  async function render() {
    const today    = new Date().toISOString().split('T')[0];
    const monthStart = today.substring(0,7) + '-01';

    UI.setContent(`<div class="page-enter" id="analyticsPage">
      <div class="d-flex align-items-center justify-content-between mb-4">
        <div>
          <h4 class="fw-800 mb-1">Analytics</h4>
          <p class="text-muted mb-0 fs-13">Monitoring performa task Anda</p>
        </div>
        <div class="d-flex gap-2 align-items-center">
          <input type="date" id="anaFrom" class="form-control form-control-sm" value="${monthStart}" style="width:150px">
          <span class="text-muted">–</span>
          <input type="date" id="anaTo"   class="form-control form-control-sm" value="${today}" style="width:150px">
          <button class="btn btn-accent btn-sm" onclick="Analytics.load()">
            <i class="fa-solid fa-chart-bar me-1"></i>Tampilkan
          </button>
          <div class="dropdown">
            <button class="btn btn-sm btn-outline-secondary dropdown-toggle" data-bs-toggle="dropdown">
              <i class="fa-solid fa-download me-1"></i>Export
            </button>
            <ul class="dropdown-menu dropdown-menu-end">
              <li><a class="dropdown-item" href="${AppConfig.baseUrl}/api/export.php?action=tasks&format=excel" target="_blank">
                <i class="fa-solid fa-file-excel me-2 text-success"></i>Tasks Excel</a></li>
              <li><a class="dropdown-item" href="${AppConfig.baseUrl}/api/export.php?action=tasks&format=csv" target="_blank">
                <i class="fa-solid fa-file-csv me-2 text-primary"></i>Tasks CSV</a></li>
              <li><a class="dropdown-item" href="${AppConfig.baseUrl}/api/export.php?action=problems&format=excel" target="_blank">
                <i class="fa-solid fa-file-excel me-2 text-warning"></i>Problems Excel</a></li>
            </ul>
          </div>
        </div>
      </div>

      <div class="row g-3 mb-4" id="anaStats">
        <div class="col-12 text-center py-4"><div class="loader-spinner mx-auto"></div></div>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-lg-8">
          <div class="card h-100">
            <div class="card-header"><h6 class="card-title">Timeline Task (per Periode)</h6></div>
            <div class="card-body"><div style="height:250px"><canvas id="chartTimeline"></canvas></div></div>
          </div>
        </div>
        <div class="col-lg-4">
          <div class="card h-100">
            <div class="card-header"><h6 class="card-title">Distribusi Status</h6></div>
            <div class="card-body d-flex align-items-center justify-content-center">
              <div style="max-width:220px;height:220px;width:100%"><canvas id="chartAnaStatus"></canvas></div>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header d-flex align-items-center gap-2">
          <h6 class="card-title flex-grow-1">Task Overdue Detail</h6>
          <span class="badge bg-danger rounded-pill" id="anaOverdueBadge">0</span>
        </div>
        <div class="card-body p-0" id="anaOverdueTable">
          <div class="page-loader" style="height:100px"><div class="loader-spinner"></div></div>
        </div>
      </div>
    </div>`);

    await load();
  }

  async function load() {
    destroyCharts();
    const from = document.getElementById('anaFrom')?.value || '';
    const to   = document.getElementById('anaTo')?.value   || '';
    const params = { from, to };

    const [summary, byStatus, timeline, overdue] = await Promise.all([
      API.get('analytics', 'summary',   params),
      API.get('analytics', 'byStatus',  params),
      API.get('analytics', 'timeline',  params),
      API.get('analytics', 'overdue'),
    ]);

    if (summary.success) renderAnaStats(summary.data);
    if (byStatus.success) renderAnaStatusChart(byStatus.data);
    if (timeline.success) renderTimeline(timeline.data);
    if (overdue.success)  renderAnaOverdue(overdue.data);
  }

  function renderAnaStats(d) {
    const rate = d.completion_rate || 0;
    document.getElementById('anaStats').innerHTML = `
      <div class="col-6 col-md-3 col-xl">
        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(99,102,241,.12);color:#6366f1"><i class="fa-solid fa-list-check"></i></div>
          <div class="stat-body"><div class="stat-value" style="color:#6366f1">${d.total||0}</div><div class="stat-label">Total Tasks</div></div>
        </div>
      </div>
      <div class="col-6 col-md-3 col-xl">
        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(16,185,129,.12);color:#10b981"><i class="fa-solid fa-circle-check"></i></div>
          <div class="stat-body"><div class="stat-value" style="color:#10b981">${d.done||0}</div><div class="stat-label">Selesai</div></div>
        </div>
      </div>
      <div class="col-6 col-md-3 col-xl">
        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(239,68,68,.12);color:#ef4444"><i class="fa-solid fa-fire"></i></div>
          <div class="stat-body"><div class="stat-value" style="color:#ef4444">${d.overdue||0}</div><div class="stat-label">Overdue</div></div>
        </div>
      </div>
      <div class="col-6 col-md-3 col-xl">
        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(99,102,241,.12);color:#6366f1"><i class="fa-solid fa-percent"></i></div>
          <div class="stat-body"><div class="stat-value" style="color:#6366f1">${rate}%</div><div class="stat-label">Completion Rate</div></div>
        </div>
      </div>
      <div class="col-6 col-md-3 col-xl">
        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(249,115,22,.12);color:#f97316"><i class="fa-solid fa-triangle-exclamation"></i></div>
          <div class="stat-body"><div class="stat-value" style="color:#f97316">${d.open_problems||0}</div><div class="stat-label">Open Problems</div></div>
        </div>
      </div>`;
  }

  function renderAnaStatusChart(data) {
    const ctx = document.getElementById('chartAnaStatus');
    if (!ctx) return;
    const colorMap = { draft:'#94a3b8', in_progress:'#6366f1', review:'#f59e0b', done:'#10b981', cancelled:'#ef4444' };
    const labelMap = { draft:'Draft', in_progress:'In Progress', review:'Review', done:'Done', cancelled:'Cancelled' };
    charts.status = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels:   data.map(d => labelMap[d.status] || d.status),
        datasets: [{ data: data.map(d=>d.count), backgroundColor: data.map(d=>colorMap[d.status]||'#94a3b8'), borderWidth:0, hoverOffset:6 }]
      },
      options: { responsive:true, maintainAspectRatio:false, cutout:'65%', plugins:{ legend:{ position:'bottom', labels:{ font:{size:11}, boxWidth:10 }} } }
    });
  }

  function renderTimeline(data) {
    const ctx = document.getElementById('chartTimeline');
    if (!ctx || !data.length) return;
    charts.timeline = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.map(d => d.period),
        datasets: [
          { label:'Total',   data: data.map(d=>d.total),   backgroundColor:'rgba(99,102,241,.2)',  borderColor:'#6366f1', borderWidth:2, borderRadius:4 },
          { label:'Selesai', data: data.map(d=>d.done),    backgroundColor:'rgba(16,185,129,.6)',  borderWidth:0, borderRadius:4 },
          { label:'Overdue', data: data.map(d=>d.overdue), backgroundColor:'rgba(239,68,68,.6)',   borderWidth:0, borderRadius:4 },
        ]
      },
      options: {
        responsive:true, maintainAspectRatio:false,
        plugins:{ legend:{ labels:{ font:{size:11}, boxWidth:10 }} },
        scales:{
          x:{ stacked:false, grid:{display:false}, ticks:{font:{size:11}} },
          y:{ stacked:false, ticks:{stepSize:1, font:{size:11}}, grid:{color:'rgba(0,0,0,.04)'} }
        }
      }
    });
  }

  function renderAnaOverdue(data) {
    const el  = document.getElementById('anaOverdueTable');
    const bdg = document.getElementById('anaOverdueBadge');
    if (bdg) bdg.textContent = data.length;
    if (!el) return;

    if (!data.length) {
      el.innerHTML = UI.emptyState('fa-check-circle', 'Tidak ada task overdue');
      return;
    }

    el.innerHTML = `<div class="table-responsive">
      <table class="table table-hover mb-0">
        <thead><tr>
          <th>Task</th><th>Kategori</th><th>Due Date</th><th>Terlambat</th><th>Prioritas</th><th>Action</th>
        </tr></thead>
        <tbody>${data.map(t => `
          <tr>
            <td><span class="fw-600 cursor-pointer text-accent" onclick="App.navigate('tasks',{taskId:${t.id}})">${UI.escHtml(t.title)}</span></td>
            <td>${t.category_name ? `<span class="cat-dot me-1" style="background:${t.category_color}"></span>${UI.escHtml(t.category_name)}` : '-'}</td>
            <td class="text-danger fw-600">${UI.formatDate(t.due_date)}</td>
            <td><span class="overdue-pill">${t.days_overdue}h</span></td>
            <td>${UI.priority(t.priority)}</td>
            <td>
              <button class="btn btn-xs btn-outline-warning p-1 px-2" onclick="App.navigate('problems',{openModal:true,taskId:${t.id}})" title="Log Problem">
                <i class="fa-solid fa-triangle-exclamation fs-11"></i>
              </button>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
  }

  function destroyCharts() {
    Object.values(charts).forEach(c => { try{c.destroy()}catch(_){} });
    charts = {};
  }

  return { render, load };
})();