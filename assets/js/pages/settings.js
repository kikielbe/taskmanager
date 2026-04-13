const Settings = (() => {

  async function render() {
    UI.setContent(`<div class="page-enter" id="settingsPage">
      <div class="mb-4">
        <h4 class="fw-800 mb-1">Settings</h4>
        <p class="text-muted mb-0 fs-13">Konfigurasi aplikasi</p>
      </div>

      <div class="row g-4">
        <!-- Appearance -->
        <div class="col-lg-6">
          <div class="card">
            <div class="card-header"><h6 class="card-title"><i class="fa-solid fa-palette me-2 text-accent"></i>Tampilan</h6></div>
            <div class="card-body">
              <div class="mb-3">
                <label class="form-label">Nama Aplikasi</label>
                <input type="text" id="setAppName" class="form-control" placeholder="Task Manager">
              </div>
              <div class="mb-3">
                <label class="form-label">Tema</label>
                <div class="d-flex gap-3">
                  <label class="d-flex align-items-center gap-2 cursor-pointer">
                    <input type="radio" name="setTheme" value="light" class="form-check-input mt-0">
                    <span class="fs-13">☀️ Light</span>
                  </label>
                  <label class="d-flex align-items-center gap-2 cursor-pointer">
                    <input type="radio" name="setTheme" value="dark" class="form-check-input mt-0">
                    <span class="fs-13">🌙 Dark</span>
                  </label>
                </div>
              </div>
              <div class="mb-3">
                <label class="form-label">Warna Aksen</label>
                <div class="d-flex gap-3 flex-wrap">
                  ${['#6366f1','#8b5cf6','#ec4899','#3b82f6','#10b981','#f59e0b','#ef4444','#f97316'].map(c =>
                    `<div class="color-swatch" data-color="${c}" style="width:32px;height:32px;border-radius:50%;background:${c};cursor:pointer;border:3px solid transparent;transition:.2s" onclick="Settings.setAccent('${c}')"></div>`
                  ).join('')}
                  <input type="color" id="setAccentCustom" class="form-control form-control-color" style="width:32px;height:32px;padding:2px;border-radius:50%;border:2px solid var(--border)">
                </div>
              </div>
              <button class="btn btn-accent btn-sm" onclick="Settings.saveAppearance()">
                <i class="fa-solid fa-save me-1"></i>Simpan Tampilan
              </button>
            </div>
          </div>
        </div>

        <!-- Telegram -->
        <div class="col-lg-6">
          <div class="card">
            <div class="card-header"><h6 class="card-title"><i class="fa-brands fa-telegram me-2" style="color:#229ed9"></i>Notifikasi Telegram</h6></div>
            <div class="card-body">
              <div class="mb-3">
                <label class="form-label">Bot Token</label>
                <input type="text" id="setTgToken" class="form-control font-monospace" placeholder="123456789:ABCdefGHIjklMNOpqrSTUvwxYZ">
                <div class="form-text">Buat bot via <a href="https://t.me/BotFather" target="_blank">@BotFather</a></div>
              </div>
              <div class="mb-3">
                <label class="form-label">Chat ID</label>
                <input type="text" id="setTgChatId" class="form-control font-monospace" placeholder="-1001234567890">
                <div class="form-text">Gunakan <a href="https://t.me/userinfobot" target="_blank">@userinfobot</a> untuk dapat Chat ID</div>
              </div>
              <div class="mb-3">
                <label class="form-label">Aktifkan Notifikasi</label>
                <div class="d-flex flex-column gap-2">
                  <div class="form-check">
                    <input class="form-check-input" type="checkbox" id="setTgOverdue" value="1">
                    <label class="form-check-label fs-13" for="setTgOverdue">Task Overdue</label>
                  </div>
                  <div class="form-check">
                    <input class="form-check-input" type="checkbox" id="setTgReminder" value="1">
                    <label class="form-check-label fs-13" for="setTgReminder">Reminder sebelum deadline</label>
                  </div>
                </div>
              </div>
              <div class="mb-3">
                <label class="form-label">Reminder (hari sebelum deadline)</label>
                <input type="number" id="setReminderDays" class="form-control" min="1" max="14" value="1" style="width:120px">
              </div>
              <div class="d-flex gap-2">
                <button class="btn btn-accent btn-sm" onclick="Settings.saveTelegram()">
                  <i class="fa-solid fa-save me-1"></i>Simpan
                </button>
                <button class="btn btn-outline-secondary btn-sm" onclick="Settings.testTelegram()">
                  <i class="fa-solid fa-paper-plane me-1"></i>Test Kirim
                </button>
                <button class="btn btn-outline-warning btn-sm" onclick="Settings.sendReminders()">
                  <i class="fa-solid fa-bell me-1"></i>Kirim Reminder Sekarang
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Categories -->
        <div class="col-12">
          <div class="card">
            <div class="card-header d-flex align-items-center justify-content-between">
              <h6 class="card-title"><i class="fa-solid fa-tags me-2 text-accent"></i>Manajemen Kategori</h6>
              <button class="btn btn-accent btn-sm" onclick="Settings.openCatModal()">
                <i class="fa-solid fa-plus me-1"></i>Tambah Kategori
              </button>
            </div>
            <div class="card-body">
              <div id="catList" class="row g-2">
                <div class="page-loader" style="height:80px"><div class="loader-spinner"></div></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Export moved to Export menu -->
        <div class="col-12">
          <div class="card">
            <div class="card-header"><h6 class="card-title"><i class="fa-solid fa-download me-2 text-accent"></i>Export Data</h6></div>
            <div class="card-body">
              <p class="text-muted fs-13 mb-0">
                <i class="fa-solid fa-arrow-left me-1"></i>
                Fitur export tersedia di menu <a href="#" onclick="App.navigate('export');return false" class="fw-600 text-accent">Export</a> di sidebar.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>`);

    await loadSettings();
    await loadCategories();

    document.getElementById('setAccentCustom')?.addEventListener('input', e => {
      Settings.setAccent(e.target.value);
    });
  }

  async function loadSettings() {
    const res = await API.get('settings', 'get');
    if (!res.success) return;
    const s = res.data;

    const el = id => document.getElementById(id);
    if (el('setAppName'))    el('setAppName').value = s.app_name || '';
    if (el('setTgToken'))    el('setTgToken').value = s.telegram_bot_token || '';
    if (el('setTgChatId'))   el('setTgChatId').value = s.telegram_chat_id || '';
    if (el('setReminderDays')) el('setReminderDays').value = s.reminder_days_before || 1;

    document.querySelectorAll('input[name="setTheme"]').forEach(r => {
      r.checked = r.value === (s.app_theme || 'light');
    });

    if (el('setTgOverdue'))  el('setTgOverdue').checked  = s.telegram_notify_overdue  === '1';
    if (el('setTgReminder')) el('setTgReminder').checked = s.telegram_notify_reminder === '1';

    // Highlight active accent
    const accent = s.accent_color || '#6366f1';
    document.querySelectorAll('.color-swatch').forEach(sw => {
      sw.style.borderColor = sw.dataset.color === accent ? '#fff' : 'transparent';
      sw.style.transform   = sw.dataset.color === accent ? 'scale(1.2)' : 'scale(1)';
    });
  }

  async function loadCategories() {
    const res = await API.get('settings', 'categories');
    const el  = document.getElementById('catList');
    if (!el) return;

    if (!res.success || !res.data.length) {
      el.innerHTML = '<p class="text-muted fs-13">Belum ada kategori.</p>';
      return;
    }

    el.innerHTML = res.data.map(c => `
      <div class="col-md-4 col-lg-3">
        <div class="d-flex align-items-center gap-2 p-2 border rounded" style="border-color:var(--border)!important">
          <div style="width:10px;height:10px;border-radius:50%;background:${c.color};flex-shrink:0"></div>
          <i class="fa-solid ${c.icon} text-muted fs-12"></i>
          <span class="fs-13 fw-600 flex-grow-1">${UI.escHtml(c.name)}</span>
          <button class="btn p-0" style="line-height:1" onclick="Settings.openCatModal(${c.id},'${UI.escHtml(c.name)}','${c.color}','${c.icon}')">
            <i class="fa-solid fa-pen fs-11 text-muted"></i>
          </button>
          <button class="btn p-0" style="line-height:1" onclick="Settings.deleteCat(${c.id})">
            <i class="fa-solid fa-xmark fs-11 text-muted"></i>
          </button>
        </div>
      </div>`).join('');
  }

  function setAccent(color) {
    document.documentElement.style.setProperty('--accent', color);
    document.querySelectorAll('.color-swatch').forEach(sw => {
      sw.style.borderColor = sw.dataset.color === color ? '#fff' : 'transparent';
      sw.style.transform   = sw.dataset.color === color ? 'scale(1.2)' : 'scale(1)';
    });
  }

  async function saveAppearance() {
    const theme  = document.querySelector('input[name="setTheme"]:checked')?.value || 'light';
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    const name   = document.getElementById('setAppName')?.value || 'Task Manager';

    const res = await API.post('settings', 'save', { app_name: name, app_theme: theme, accent_color: accent });
    if (res.success) {
      App.applyTheme(theme);
      document.title = name;
      UI.toast('Tampilan disimpan', 'success');
    } else {
      UI.toast(res.message, 'error');
    }
  }

  async function saveTelegram() {
    const res = await API.post('settings', 'save', {
      telegram_bot_token:      document.getElementById('setTgToken')?.value || '',
      telegram_chat_id:        document.getElementById('setTgChatId')?.value || '',
      telegram_notify_overdue: document.getElementById('setTgOverdue')?.checked ? '1' : '0',
      telegram_notify_reminder:document.getElementById('setTgReminder')?.checked ? '1' : '0',
      reminder_days_before:    document.getElementById('setReminderDays')?.value || '1',
    });
    if (res.success) UI.toast('Konfigurasi Telegram disimpan', 'success');
    else UI.toast(res.message, 'error');
  }

  async function testTelegram() {
    const token  = document.getElementById('setTgToken')?.value;
    const chatId = document.getElementById('setTgChatId')?.value;
    if (!token || !chatId) { UI.toast('Isi Bot Token dan Chat ID terlebih dahulu', 'warning'); return; }

    UI.toast('Mengirim test message...', 'info');
    const res = await API.post('settings', 'test_telegram', { token, chat_id: chatId });
    if (res.success) UI.toast('✅ ' + res.message, 'success');
    else UI.toast('❌ ' + res.message, 'error');
  }

  async function sendReminders() {
    UI.toast('Mengirim reminders...', 'info');
    const res = await API.post('settings', 'send_reminders');
    if (res.success) UI.toast(res.message, 'success');
    else UI.toast(res.message, 'error');
  }

  function openCatModal(id = null, name = '', color = '#6366f1', icon = 'fa-tag') {
    Swal.fire({
      title: id ? 'Edit Kategori' : 'Tambah Kategori',
      html: `
        <input type="text" id="catName" class="swal2-input" placeholder="Nama kategori" value="${UI.escHtml(name)}">
        <div class="d-flex gap-3 align-items-center justify-content-center mt-2">
          <div>
            <label class="form-label fs-12">Warna</label>
            <input type="color" id="catColor" class="form-control form-control-color" value="${color}" style="width:50px;height:36px">
          </div>
          <div>
            <label class="form-label fs-12">Icon (FA class)</label>
            <input type="text" id="catIcon" class="form-control form-control-sm" value="${icon}" placeholder="fa-tag" style="width:150px">
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: id ? 'Update' : 'Tambah',
      confirmButtonColor: 'var(--accent)',
      preConfirm: async () => {
        const catName = document.getElementById('catName').value.trim();
        if (!catName) { Swal.showValidationMessage('Nama wajib diisi'); return false; }
        const payload = {
          id: id || undefined,
          name: catName,
          color: document.getElementById('catColor').value,
          icon:  document.getElementById('catIcon').value || 'fa-tag',
        };
        const res = await API.post('settings', 'cat_save', payload);
        if (!res.success) { Swal.showValidationMessage(res.message); return false; }
        return res;
      }
    }).then(async result => {
      if (result.isConfirmed) {
        UI.toast(id ? 'Kategori diperbarui' : 'Kategori ditambahkan', 'success');
        await loadCategories();
      }
    });
  }

  async function deleteCat(id) {
    if (!await UI.confirm('Hapus Kategori?', 'Task dengan kategori ini akan menjadi uncategorized.')) return;
    const res = await API.post('settings', 'cat_delete', { id });
    if (res.success) {
      UI.toast('Kategori dihapus', 'success');
      await loadCategories();
    }
  }

  function doExport(type, format) {
    const from = document.getElementById('exportFrom')?.value || '';
    const to   = document.getElementById('exportTo')?.value   || '';
    const url  = `${AppConfig.baseUrl}/api/export.php?action=${type}&format=${format}&from=${from}&to=${to}`;
    window.open(url, '_blank');
    return false;
  }

  return { render, setAccent, saveAppearance, saveTelegram, testTelegram, sendReminders, openCatModal, deleteCat, doExport };
})();
