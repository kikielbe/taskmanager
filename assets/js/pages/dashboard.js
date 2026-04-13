// ============================================
// assets/js/pages/dashboard.js
// ============================================

const Dashboard = (() => {

  let charts = {};

  async function render() {
    UI.setContent(`<div class="page-enter" id="dashboardPage">
      <div class="d-flex align-items-center justify-content-between mb-4">
        <div>
          <h4 class="fw-800 mb-1">Dashboard</h4>
          <p class="text-muted mb-0 fs-13">Overview semua task Anda</p>
        </div>
        <button class="btn btn-accent" onclick="App.navigate('tasks', {openModal:true})">
          <i class="fa-solid fa-plus me-2"></i>Tambah Task
        </button>
      </div>

      <!-- Stat Cards -->
      <div class="row g-3 mb-4" id="statCards">
        ${skeletonCards(5)}
      </div>

      <!-- Charts + Activity -->
      <div class="row g-3 mb-4">
        <div class="col-lg-4">
          <div class="card h-100">
            <div class="card-header d-flex justify-content-between align-items-center">
              <h6 class="card-title">Status Task</h6>
            </div>
            <div class="card-body d-flex align-items-center justify-content-center">
              <div class="chart-container" style="width:100%;max-width:260px;height:220px">
                <canvas id="chartStatus"></canvas>
              </div>
            </div>
          </div>
        </div>
        <div class="col-lg-4">
          <div class="card h-100">
            <div class="card-header">
              <h6 class="card-title">Task per Kategori</h6>
            </div>
            <div class="card-body">
              <div class="chart-container" style="height:220px">
                <canvas id="chartCategory"></canvas>
              </div>
            </div>
          </div>
        </div>
        <div class="col-lg-4">
          <div class="card h-100">
            <div class="card-header">
              <h6 class="card-title">Aktivitas Terbaru</h6>
            </div>
            <div class="card-body p-0">
              <div id="activityList" style="max-height:260px;overflow-y:auto">
                <div class="page-loader" style="height:100px"><div class="loader-spinner"></div></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Overdue + Upcoming -->
      <div class="row g-3">
        <div class="col-lg-6">
          <div class="card">
            <div class="card-header d-flex align-items-center gap-2">
              <h6 class="card-title flex-grow-1">Task Overdue</h6>
              <span class="badge bg-danger rounded-pill" id="overdueCount">0</span>
            </div>
            <div class="card-body p-0" id="overdueList">
              <div class="page-loader" style="height:80px"><div class="loader-spinner"></div></div>
            </div>
          </div>
        </div>
        <div class="col-lg-6">
          <div class="card">
            <div class="card-header d-flex align-items-center gap-2">
              <h6 class="card-title flex-grow-1">Jatuh Tempo Hari Ini</h6>
              <span class="badge rounded-pill" style="background:var(--accent)" id="todayCount">0</span>
            </div>
            <div class="card-body p-0" id="todayList">
              <div class="page-loader" style="height:80px"><div class="loader-spinner"></div></div>
            </div>
          </div>
        </div>
      </div>
    </div>`);

    destroyCharts();
    await loadData();
  }

  function skeletonCards(n) {
    return Array(n).fill(0).map(() =>
      `<div class="col-6 col-md-4 col-xl">
        <div class="stat-card"><div class="stat-icon bg-accent-soft"></div>
        <div class="stat-body">
          <div class="bg-body-secondary rounded" style="height:28px;width:60%;margin-bottom:8px"></div>
          <div class="bg-body-secondary rounded" style="height:14px;width:80%"></div>
        </div></div>
      </div>`
    ).join('');
  }

  async function loadData() {
    const today = new Date().toISOString().split('T')[0];
    const from  = new Date(new Date().setDate(1)).toISOString().split('T')[0];

    const [summary, byStatus, byCategory, activity, overdue] = await Promise.all([
      API.get('analytics', 'summary', { from, to: today }),
      API.get('analytics', 'byStatus', { from, to: today }),
      API.get('analytics', 'byCategory', { from, to: today }),
      API.get('analytics', 'activity', { limit: 15 }),
      API.get('analytics', 'overdue'),
    ]);

    if (summary.success) renderStats(summary.data);
    if (byStatus.success) renderStatusChart(byStatus.data);
    if (byCategory.success) renderCategoryChart(byCategory.data);
    if (activity.success) renderActivity(activity.data);
    if (overdue.success) renderOverdue(overdue.data);
    await renderToday();
  }

  function renderStats(d) {
    const stats = [
      { icon:'fa-list-check',    color:'#6366f1', bg:'rgba(99,102,241,.12)',  value: d.total,           label:'Total Tasks' },
      { icon:'fa-spinner',       color:'#f59e0b', bg:'rgba(245,158,11,.12)', value: d.in_progress,     label:'In Progress' },
      { icon:'fa-circle-check',  color:'#10b981', bg:'rgba(16,185,129,.12)', value: d.done,            label:'Selesai' },
      { icon:'fa-fire',          color:'#ef4444', bg:'rgba(239,68,68,.12)',  value: d.overdue,         label:'Overdue' },
      { icon:'fa-triangle-exclamation', color:'#f97316', bg:'rgba(249,115,22,.12)', value: d.open_problems, label:'Open Problems' },
    ];

    document.getElementById('statCards').innerHTML = stats.map(s => `
      <div class="col-6 col-md-4 col-xl">
        <div class="stat-card">
          <div class="stat-icon" style="background:${s.bg};color:${s.color}">
            <i class="fa-solid ${s.icon}"></i>
          </div>
          <div class="stat-body">
            <div class="stat-value" style="color:${s.color}">${s.value ?? 0}</div>
            <div class="stat-label">${s.label}</div>
          </div>
        </div>
      </div>`).join('');
  }

  function renderStatusChart(data) {
    const ctx = document.getElementById('chartStatus');
    if (!ctx) return;

    const statusMap = {
      draft: { label:'Draft', color:'#94a3b8' },
      in_progress: { label:'In Progress', color:'#6366f1' },
      review: { label:'Review', color:'#f59e0b' },
      done: { label:'Done', color:'#10b981' },
      cancelled: { label:'Cancelled', color:'#ef4444' },
    };

    const labels  = data.map(d => statusMap[d.status]?.label || d.status);
    const values  = data.map(d => d.count);
    const colors  = data.map(d => statusMap[d.status]?.color || '#6366f1');

    charts.status = new Chart(ctx, {
      type: 'doughnut',
      data: { labels, datasets: [{ data: values, backgroundColor: colors, borderWidth: 0, hoverOffset: 6 }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: '68%',
        plugins: {
          legend: { position: 'bottom', labels: { font: { size: 11, family:'Plus Jakarta Sans' }, padding: 12, boxWidth: 10 } },
        },
      }
    });
  }

  function renderCategoryChart(data) {
    const ctx = document.getElementById('chartCategory');
    if (!ctx || !data.length) return;

    charts.category = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.map(d => d.name || 'Uncategorized'),
        datasets: [
          { label:'Total',  data: data.map(d=>d.total),   backgroundColor: data.map(d=>d.color+'33'), borderColor: data.map(d=>d.color), borderWidth: 2, borderRadius: 4 },
          { label:'Selesai', data: data.map(d=>d.done),    backgroundColor: data.map(d=>d.color),      borderWidth: 0, borderRadius: 4 },
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { font: { size: 11 }, boxWidth: 10 } } },
        scales: {
          x: { ticks: { font: { size: 10 } }, grid: { display: false } },
          y: { ticks: { stepSize: 1, font: { size: 11 } }, grid: { color: 'rgba(0,0,0,.05)' } },
        },
      }
    });
  }

  function renderActivity(data) {
    const el = document.getElementById('activityList');
    if (!el) return;

    const iconMap = {
      created:'fa-plus text-success', updated:'fa-pen text-warning',
      deleted:'fa-trash text-danger', status_changed:'fa-arrow-right text-accent',
      resolved:'fa-check text-success',
    };

    if (!data.length) {
      el.innerHTML = UI.emptyState('fa-clock', 'Belum ada aktivitas');
      return;
    }

    el.innerHTML = data.map(a => {
      const icon = iconMap[a.action] || 'fa-circle text-muted';
      const time = new Date(a.created_at).toLocaleString('id-ID', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' });
      return `<div class="d-flex gap-3 px-3 py-2 border-bottom" style="border-color:var(--border)!important">
        <div class="mt-1"><i class="fa-solid ${icon}" style="font-size:12px"></i></div>
        <div class="flex-grow-1 min-w-0">
          <div class="fs-13 fw-500 text-truncate">${UI.escHtml(a.entity_title || a.description)}</div>
          <div class="fs-12 text-muted">${time}</div>
        </div>
      </div>`;
    }).join('');
  }

  function renderOverdue(data) {
    const el    = document.getElementById('overdueList');
    const count = document.getElementById('overdueCount');
    if (!el) return;
    if (count) count.textContent = data.length;

    if (!data.length) {
      el.innerHTML = UI.emptyState('fa-check-circle', 'Tidak ada task overdue', '', '');
      return;
    }

    el.innerHTML = `<div class="p-2">${data.slice(0,5).map(t => `
      <div class="d-flex align-items-center gap-2 p-2 border-bottom cursor-pointer"
           style="border-color:var(--border)!important"
           onclick="App.navigate('tasks',{taskId:${t.id}})">
        <span class="cat-dot" style="background:${t.category_color||'#94a3b8'}"></span>
        <div class="flex-grow-1 min-w-0">
          <div class="fs-13 fw-600 text-truncate">${UI.escHtml(t.title)}</div>
          <div class="fs-12 text-muted">${UI.formatDate(t.due_date)} · ${t.days_overdue}h terlambat</div>
        </div>
        ${UI.priority(t.priority)}
      </div>`).join('')}
    </div>`;
  }

  async function renderToday() {
    const today = new Date().toISOString().split('T')[0];
    const res = await API.get('tasks', 'list', { due_from: today, due_to: today, per_page: 10 });
    const el  = document.getElementById('todayList');
    const cnt = document.getElementById('todayCount');
    if (!el) return;

    const data = res.success ? res.data.tasks : [];
    if (cnt) cnt.textContent = data.length;

    if (!data.length) {
      el.innerHTML = UI.emptyState('fa-sun', 'Tidak ada task hari ini', '');
      return;
    }

    el.innerHTML = `<div class="p-2">${data.map(t => `
      <div class="d-flex align-items-center gap-2 p-2 border-bottom cursor-pointer"
           style="border-color:var(--border)!important"
           onclick="App.navigate('tasks',{taskId:${t.id}})">
        <span class="cat-dot" style="background:${t.category_color||'#94a3b8'}"></span>
        <div class="flex-grow-1 min-w-0">
          <div class="fs-13 fw-600 text-truncate ${t.status==='done'?'text-decoration-line-through text-muted':''}">${UI.escHtml(t.title)}</div>
          <div class="fs-12">${UI.progressBar(t.progress, t.status==='done')}</div>
        </div>
        ${UI.badge(t.status)}
      </div>`).join('')}
    </div>`;
  }

  function destroyCharts() {
    Object.values(charts).forEach(c => { try { c.destroy(); } catch(_) {} });
    charts = {};
  }

  return { render };
})();
