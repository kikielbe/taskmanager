// ============================================
// assets/js/app.js — Core SPA Router
// ============================================

'use strict';

const App = (() => {

  // ── State ─────────────────────────────────
  let currentPage = null;
  let theme       = 'light'; // akan di-set saat init()

  const pages = {
    dashboard: { label: 'Dashboard',  module: () => Dashboard },
    tasks:     { label: 'Tasks',      module: () => Tasks },
    calendar:  { label: 'Kalender',   module: () => Calendar },
    analytics: { label: 'Analytics',  module: () => Analytics },
    problems:  { label: 'Problems',   module: () => Problems },
    export:    { label: 'Export',     module: () => Export },
    settings:  { label: 'Settings',   module: () => Settings },
  };

  // ── Init ──────────────────────────────────
  function init() {
    // AppConfig sudah tersedia karena inline script ada sebelum file ini
    theme = (window.AppConfig && AppConfig.theme) ? AppConfig.theme : 'light';

    bindSidebar();
    bindTheme();
    updateDate();
    setInterval(updateDate, 60000);

    // Read hash or default
    const hash = location.hash.replace('#', '') || 'dashboard';
    navigate(hash in pages ? hash : 'dashboard');

    // Badge updates every 2min
    updateBadges();
    setInterval(updateBadges, 120000);
  }

  // ── Navigate ──────────────────────────────
  async function navigate(page, params = {}) {
    if (!(page in pages)) page = 'dashboard';

    showLoader();
    setActive(page);
    setBreadcrumb(pages[page].label);
    location.hash = page;
    currentPage   = page;

    try {
      const mod = pages[page].module();
      if (mod && typeof mod.render === 'function') {
        await mod.render(params);
      }
    } catch (err) {
      console.error('Page render error:', err);
      showError('Gagal memuat halaman.');
    }
  }

  // ── Sidebar Bindings ──────────────────────
  function bindSidebar() {
    document.querySelectorAll('.nav-item[data-page]').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        navigate(el.dataset.page);
      });
    });

    document.getElementById('sidebarToggle')?.addEventListener('click', () => {
      document.body.classList.toggle('sidebar-collapsed');
      // On mobile, toggle open class instead
      if (window.innerWidth <= 768) {
        document.getElementById('sidebar')?.classList.toggle('mobile-open');
        document.body.classList.remove('sidebar-collapsed');
      }
    });
  }

  // ── Theme ─────────────────────────────────
  function bindTheme() {
    const btn  = document.getElementById('themeToggle');
    const icon = document.getElementById('themeIcon');

    applyTheme(theme);

    btn?.addEventListener('click', () => {
      theme = theme === 'light' ? 'dark' : 'light';
      applyTheme(theme);
      API.post('settings', 'save', { app_theme: theme });
    });
  }

  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    const icon = document.getElementById('themeIcon');
    if (icon) {
      icon.className = t === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    }
    theme = t;
  }

  // ── Helpers ───────────────────────────────
  function showLoader() {
    document.getElementById('pageContent').innerHTML =
      '<div class="page-loader"><div class="loader-spinner"></div></div>';
  }

  function showError(msg) {
    document.getElementById('pageContent').innerHTML =
      `<div class="empty-state"><i class="fa-solid fa-circle-exclamation text-danger"></i><h6>Terjadi Kesalahan</h6><p>${msg}</p></div>`;
  }

  function setActive(page) {
    document.querySelectorAll('.nav-item[data-page]').forEach(el => {
      el.classList.toggle('active', el.dataset.page === page);
    });
  }

  function setBreadcrumb(label) {
    const bc = document.getElementById('breadcrumb');
    if (bc) bc.innerHTML = `<li class="breadcrumb-item active">${label}</li>`;
  }

  function updateDate() {
    const el = document.getElementById('currentDate');
    if (el) {
      const now = new Date();
      el.textContent = now.toLocaleDateString('id-ID', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      });
    }
  }

  async function updateBadges() {
    try {
      const data = await API.get('analytics', 'summary');
      if (data.success) {
        const s = data.data;
        const od = document.getElementById('badge-overdue');
        const pb = document.getElementById('badge-problems');
        if (od) od.textContent = s.overdue > 0 ? s.overdue : '';
        if (pb) pb.textContent = s.open_problems > 0 ? s.open_problems : '';
      }
    } catch(_) {}
  }

  return { init, navigate, updateBadges, applyTheme };
})();

// ============================================
// API Helper — centralized AJAX
// ============================================

const API = (() => {

  function getBase() {
    return ((window.AppConfig && AppConfig.baseUrl) ? AppConfig.baseUrl : '') + '/api/';
  }

  async function request(endpoint, action, params = {}, method = 'GET') {
    let url  = getBase() + endpoint + '.php?action=' + action;
    let opts = { headers: { 'Accept': 'application/json' } };

    if (method === 'GET') {
      const q = new URLSearchParams(params).toString();
      if (q) url += '&' + q;
      opts.method = 'GET';
    } else {
      opts.method = 'POST';
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(params);
    }

    const resp = await fetch(url, opts);
    if (!resp.ok && resp.status !== 400 && resp.status !== 404) {
      throw new Error('HTTP ' + resp.status);
    }
    return resp.json();
  }

  return {
    get:  (ep, action, params = {}) => request(ep, action, params, 'GET'),
    post: (ep, action, params = {}) => request(ep, action, params, 'POST'),
  };
})();

// ============================================
// UI Helpers — toasts, confirms, forms
// ============================================

const UI = (() => {

  function toast(msg, type = 'success') {
    const icons = { success: 'success', error: 'error', warning: 'warning', info: 'info' };
    Swal.fire({
      toast: true, position: 'top-end', showConfirmButton: false,
      timer: 3000, timerProgressBar: true,
      icon: icons[type] || 'info',
      title: msg,
      customClass: { popup: 'swal2-toast-custom' },
    });
  }

  async function confirm(title, text = '', icon = 'warning') {
    const result = await Swal.fire({
      title, text, icon,
      showCancelButton: true,
      confirmButtonText: 'Ya, lanjutkan',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#ef4444',
      reverseButtons: true,
    });
    return result.isConfirmed;
  }

  function setContent(html) {
    const el = document.getElementById('pageContent');
    el.innerHTML = html;
    el.querySelector('.page-enter') || el.firstElementChild?.classList.add('page-enter');
  }

  function badge(status) {
    const map = {
      draft:       'draft',
      in_progress: 'in_progress',
      review:      'review',
      done:        'done',
      cancelled:   'cancelled',
    };
    const label = {
      draft:'Draft', in_progress:'In Progress',
      review:'Review', done:'Done', cancelled:'Cancelled'
    };
    const cls = map[status] || 'draft';
    return `<span class="badge-status ${cls}">${label[cls] || status}</span>`;
  }

  function priority(p) {
    const labels = { low:'Low', medium:'Medium', high:'High', urgent:'Urgent' };
    return `<span class="badge-priority ${p}">${labels[p] || p}</span>`;
  }

  function progressBar(pct, isDone = false) {
    const cls  = isDone ? 'done' : '';
    const safeP= Math.min(100, Math.max(0, pct));
    return `<div class="progress-custom"><div class="progress-fill ${cls}" style="width:${safeP}%"></div></div>`;
  }

  function emptyState(icon, title, desc = '', action = '') {
    return `<div class="empty-state">
      <i class="fa-solid ${icon}"></i>
      <h6>${title}</h6>
      ${desc ? `<p>${desc}</p>` : ''}
      ${action}
    </div>`;
  }

  function formatDate(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('id-ID', { day:'numeric', month:'short', year:'numeric' });
  }

  function daysLabel(days) {
    if (days === null || days === undefined) return '';
    if (days < 0)  return `<span class="overdue-pill"><i class="fa-solid fa-fire"></i>${Math.abs(days)}h overdue</span>`;
    if (days === 0) return `<span class="badge bg-warning text-dark" style="font-size:10px">Hari ini!</span>`;
    if (days <= 3)  return `<span class="badge bg-warning text-dark" style="font-size:10px">${days}h lagi</span>`;
    return `<span class="text-muted fs-12">${days}h lagi</span>`;
  }

  function escHtml(str) {
    return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  return { toast, confirm, setContent, badge, priority, progressBar, emptyState, formatDate, daysLabel, escHtml };
})();

// ── Bootstrap ──────────────────────────────
document.addEventListener('DOMContentLoaded', () => App.init());
