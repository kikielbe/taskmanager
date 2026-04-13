<?php
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/auth.php';
$appName    = getSetting('app_name', 'Task Manager');
$theme      = getSetting('app_theme', 'light');
$accentColor= getSetting('accent_color', '#6366f1');
$user       = currentUser();
?>
<!DOCTYPE html>
<html lang="id" data-theme="<?= $theme ?>">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title><?= htmlspecialchars($appName) ?></title>

<!-- Bootstrap 5 -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css">
<!-- Font Awesome -->
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
<!-- SweetAlert2 -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/sweetalert2@11/dist/sweetalert2.min.css">
<!-- Google Fonts -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
<!-- App CSS -->
<link rel="stylesheet" href="assets/css/app.css">
<style>:root { --accent: <?= $accentColor ?>; }</style>
</head>
<body>

<!-- ═══ SIDEBAR ═══════════════════════════════════════════ -->
<aside class="sidebar" id="sidebar">
  <div class="sidebar-brand">
    <div class="brand-icon">
      <i class="fa-solid fa-bolt-lightning"></i>
    </div>
    <span class="brand-name"><?= htmlspecialchars($appName) ?></span>
  </div>

  <nav class="sidebar-nav">
    <div class="nav-section-label">MAIN</div>
    <a href="#" class="nav-item active" data-page="dashboard">
      <i class="fa-solid fa-gauge-high nav-icon"></i>
      <span>Dashboard</span>
    </a>
    <a href="#" class="nav-item" data-page="tasks">
      <i class="fa-solid fa-list-check nav-icon"></i>
      <span>Tasks</span>
      <span class="nav-badge" id="badge-overdue"></span>
    </a>
    <a href="#" class="nav-item" data-page="calendar">
      <i class="fa-solid fa-calendar-days nav-icon"></i>
      <span>Kalender</span>
    </a>

    <div class="nav-section-label mt-3">MONITOR</div>
    <a href="#" class="nav-item" data-page="analytics">
      <i class="fa-solid fa-chart-line nav-icon"></i>
      <span>Analytics</span>
    </a>
    <a href="#" class="nav-item" data-page="problems">
      <i class="fa-solid fa-triangle-exclamation nav-icon"></i>
      <span>Problems</span>
      <span class="nav-badge nav-badge-danger" id="badge-problems"></span>
    </a>

    <div class="nav-section-label mt-3">SYSTEM</div>
    <a href="#" class="nav-item" data-page="export">
      <i class="fa-solid fa-download nav-icon"></i>
      <span>Export</span>
    </a>
    <a href="#" class="nav-item" data-page="settings">
      <i class="fa-solid fa-gear nav-icon"></i>
      <span>Settings</span>
    </a>
  </nav>

  <div class="sidebar-footer">
    <div class="user-card">
      <div class="user-avatar"><i class="fa-solid fa-user"></i></div>
      <div class="user-info">
        <span class="user-name"><?= htmlspecialchars($user['full_name']) ?></span>
        <span class="user-role"><?= htmlspecialchars($user['username']) ?></span>
      </div>
      <div class="d-flex gap-1">
        <button class="btn-theme-toggle" id="themeToggle" title="Toggle Theme">
          <i class="fa-solid fa-moon" id="themeIcon"></i>
        </button>
        <a href="logout.php" class="btn-theme-toggle" title="Logout"
           id="btnLogout">
          <i class="fa-solid fa-right-from-bracket"></i>
        </a>
      </div>
    </div>
  </div>
</aside>

<!-- ═══ MAIN WRAPPER ══════════════════════════════════════ -->
<div class="main-wrapper" id="mainWrapper">

  <!-- TOPBAR -->
  <header class="topbar">
    <div class="topbar-left">
      <button class="sidebar-toggle" id="sidebarToggle">
        <i class="fa-solid fa-bars"></i>
      </button>
      <nav aria-label="breadcrumb" class="ms-3">
        <ol class="breadcrumb mb-0" id="breadcrumb">
          <li class="breadcrumb-item active">Dashboard</li>
        </ol>
      </nav>
    </div>
    <div class="topbar-right">
      <div class="topbar-date fw-600">
        <i class="fa-regular fa-calendar me-2"></i>
        <span id="currentDate"></span>
      </div>
    </div>
  </header>

  <!-- PAGE CONTENT -->
  <main class="page-content" id="pageContent">
    <div class="page-loader" id="pageLoader">
      <div class="loader-spinner"></div>
    </div>
  </main>

</div><!-- /main-wrapper -->

<!-- ═══ SCRIPTS ══════════════════════════════════════════ -->

<!-- 1. AppConfig HARUS pertama sebelum semua JS -->
<script>
window.AppConfig = {
  appName:     <?= json_encode($appName) ?>,
  theme:       <?= json_encode($theme) ?>,
  accentColor: <?= json_encode($accentColor) ?>,
  baseUrl:     <?= json_encode(rtrim(dirname($_SERVER['SCRIPT_NAME']), '/')) ?>,
};
</script>

<!-- 2. Libraries CDN -->
<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11/dist/sweetalert2.all.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/fullcalendar@6.1.11/index.global.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/sortablejs@1.15.2/Sortable.min.js"></script>

<!-- 3. Page Modules -->
<script src="assets/js/pages/dashboard.js"></script>
<script src="assets/js/pages/tasks.js"></script>
<script src="assets/js/pages/calendar.js"></script>
<script src="assets/js/pages/analytics.js"></script>
<script src="assets/js/pages/problems.js"></script>
<script src="assets/js/pages/settings.js"></script>
<script src="assets/js/pages/export.js"></script>

<!-- 4. App Core (router - paling terakhir) -->
<script src="assets/js/app.js"></script>
<!-- Logout SweetAlert -->
<script>
document.getElementById('btnLogout')?.addEventListener('click', async function(e) {
  e.preventDefault();
  const result = await Swal.fire({
    title:             'Logout?',
    text:              'Yakin ingin keluar dari aplikasi?',
    icon:              'question',
    showCancelButton:  true,
    confirmButtonText: '<i class="fa-solid fa-right-from-bracket me-1"></i>Ya, Logout',
    cancelButtonText:  'Batal',
    confirmButtonColor:'#ef4444',
    reverseButtons:    true,
  });
  if (result.isConfirmed) window.location.href = 'logout.php';
});
</script>

</body>
</html>
