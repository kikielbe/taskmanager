# 📋 Task Manager — Panduan Instalasi

Pakai SSH untuk PUSH kek gitHub

Aplikasi Task Management berbasis SPA (Single Page Application) dengan PHP + MySQL.

---

## 🗂 Struktur File

```
taskmanager/
├── index.php               ← Entry point utama (1 file)
├── config.php              ← Koneksi DB & helper functions
├── database.sql            ← Schema database
├── cron_reminder.php       ← Script cron untuk Telegram
│
├── api/
│   ├── tasks.php           ← CRUD Main Task
│   ├── subtasks.php        ← CRUD Sub Task
│   ├── problems.php        ← CRUD Problem & Tindak Lanjut
│   ├── calendar.php        ← Event kalender
│   ├── analytics.php       ← Data dashboard & analytics
│   ├── settings.php        ← Konfigurasi & kategori
│   └── export.php          ← Export Excel/CSV
│
└── assets/
    ├── css/app.css         ← Semua styling
    └── js/
        ├── app.js          ← Core router & helpers
        └── pages/
            ├── dashboard.js
            ├── tasks.js
            ├── calendar.js
            ├── analytics.js
            ├── problems.js
            └── settings.js
```

---

## ⚙️ Instalasi

### 1. Database

Buat database dan import schema:

```sql
-- Di phpMyAdmin atau MySQL CLI:
CREATE DATABASE taskmanager CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Lalu import file database.sql
mysql -u root -p taskmanager < database.sql
```

### 2. Konfigurasi Database

Edit file `config.php`:

```php
define('DB_HOST', 'localhost');   // Host MySQL
define('DB_USER', 'root');        // Username MySQL
define('DB_PASS', '');            // Password MySQL
define('DB_NAME', 'taskmanager'); // Nama database
```

### 3. Upload ke Server / Localhost

**XAMPP / WAMP (localhost):**
```
Letakkan folder di: htdocs/taskmanager/
Akses via: http://localhost/taskmanager/
```

**Hosting cPanel:**
```
Upload ke: public_html/taskmanager/
Akses via: https://domain.com/taskmanager/
```

### 4. Pengaturan Awal

Buka aplikasi → menu **Settings**:
- Atur nama aplikasi & tema
- Input Bot Token & Chat ID Telegram
- Kustomisasi kategori sesuai kebutuhan

---

## 🤖 Setup Telegram Bot

### Langkah 1: Buat Bot
1. Buka Telegram → cari **@BotFather**
2. Ketik `/newbot`
3. Ikuti instruksi → copy **Bot Token**

### Langkah 2: Dapatkan Chat ID
1. Buka Telegram → cari **@userinfobot**
2. Ketik `/start` → copy **Chat ID** Anda
3. (Untuk notif ke grup: tambahkan bot ke grup, lalu gunakan Chat ID grup)

### Langkah 3: Input di Settings
1. Buka Settings → Notifikasi Telegram
2. Paste Bot Token & Chat ID
3. Klik **Test Kirim** untuk verifikasi
4. Simpan konfigurasi

---

## ⏰ Setup Cron Job (Otomatis Reminder)

### Di cPanel Hosting:
```
Cron Expression : 0 8 * * *
Command         : php /home/username/public_html/taskmanager/cron_reminder.php
```

### Di Server Linux (SSH):
```bash
crontab -e

# Tambahkan baris ini (jalan setiap hari jam 08:00):
0 8 * * * php /var/www/html/taskmanager/cron_reminder.php >> /var/log/taskmanager_cron.log 2>&1
```

### Atau Manual via Settings:
Klik tombol **"Kirim Reminder Sekarang"** di halaman Settings untuk trigger manual.

---

## 🎨 Fitur Tema

- **Light / Dark mode** — toggle di sidebar kiri bawah
- **Warna aksen** — 8 pilihan preset + color picker custom
- Tema tersimpan otomatis ke database

---

## 📤 Export Data

**Via halaman Analytics atau Settings → Export Data:**
- Export Tasks ke **Excel (.xls)** atau **CSV**
- Export Problems ke **Excel (.xls)**
- Support filter by date range

---

## 📌 Catatan Penting

1. **PHP versi minimum**: 8.0 (menggunakan `match`, `named args`, `nullsafe`)
2. **MySQL versi minimum**: 5.7 / MariaDB 10.3
3. **Extension PHP yang dibutuhkan**: `pdo_mysql`, `curl`, `json`
4. Untuk production, disarankan gunakan HTTPS
5. File `config.php` jangan diekspos — tambahkan ke `.htaccess` jika perlu:

```apache
# .htaccess (opsional, proteksi config)
<Files "config.php">
    Order allow,deny
    Deny from all
</Files>
```

---

## 🐛 Troubleshooting

| Masalah | Solusi |
|---|---|
| Halaman kosong / error 500 | Cek konfigurasi DB di `config.php` |
| Task tidak muncul | Pastikan database sudah di-import |
| Telegram tidak terkirim | Verifikasi Bot Token & Chat ID, cek CURL enabled |
| Export gagal | Pastikan extension `zip` atau headers tidak corrupt |
| Kalender kosong | Pastikan ada task dengan due_date di bulan bersangkutan |

---

## 📱 Stack Teknologi

| Layer | Teknologi |
|---|---|
| Backend | PHP 8+ |
| Database | MySQL / MariaDB |
| Frontend | Bootstrap 5.3 |
| Charts | Chart.js 4 |
| Calendar | FullCalendar 6 |
| Alert/Confirm | SweetAlert2 |
| Icons | Font Awesome 6 |
| Drag & Drop | SortableJS |
| Font | Plus Jakarta Sans |

---

*Task Manager v1.0.0 — Dibuat dengan ❤️ untuk Content Creator*
