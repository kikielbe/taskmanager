<?php
// ============================================
// setup_password.php
// Jalankan SEKALI untuk set password admin.
// Hapus file ini setelah digunakan!
// Akses: http://localhost/taskmanager/setup_password.php
// ============================================
require_once __DIR__ . '/config.php';

$done = false;
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username'] ?? 'admin');
    $password = trim($_POST['password'] ?? '');
    $confirm  = trim($_POST['confirm']  ?? '');

    if (strlen($password) < 6) {
        $error = 'Password minimal 6 karakter.';
    } elseif ($password !== $confirm) {
        $error = 'Konfirmasi password tidak cocok.';
    } else {
        $hash = password_hash($password, PASSWORD_DEFAULT);
        try {
            $db   = getDB();
            $check = $db->prepare("SELECT id FROM users WHERE username = ?");
            $check->execute([$username]);
            if ($check->fetch()) {
                $db->prepare("UPDATE users SET password = ? WHERE username = ?")->execute([$hash, $username]);
            } else {
                $db->prepare("INSERT INTO users (username, password, full_name, role) VALUES (?,?,'Administrator','admin')")->execute([$username, $hash]);
            }
            $done = true;
        } catch (Exception $e) {
            $error = 'DB Error: ' . $e->getMessage();
        }
    }
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<title>Setup Password Admin</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css">
<style>
  body { background: #f0f2f8; font-family: sans-serif; display:flex; align-items:center; justify-content:center; min-height:100vh; }
  .card { max-width:420px; width:100%; border-radius:16px; }
</style>
</head>
<body>
<div class="card shadow p-4">
  <h5 class="fw-bold mb-1">⚙️ Setup Password Admin</h5>
  <p class="text-muted small mb-3">Jalankan sekali lalu hapus file ini!</p>

  <?php if ($done): ?>
    <div class="alert alert-success">
      ✅ Password berhasil diset! Sekarang <a href="login.php">Login</a> dan hapus file ini.
    </div>
  <?php else: ?>
    <?php if ($error): ?><div class="alert alert-danger"><?= htmlspecialchars($error) ?></div><?php endif; ?>
    <form method="POST">
      <div class="mb-3">
        <label class="form-label fw-bold">Username</label>
        <input type="text" name="username" class="form-control" value="admin">
      </div>
      <div class="mb-3">
        <label class="form-label fw-bold">Password Baru</label>
        <input type="password" name="password" class="form-control" placeholder="Min. 6 karakter">
      </div>
      <div class="mb-3">
        <label class="form-label fw-bold">Konfirmasi Password</label>
        <input type="password" name="confirm" class="form-control">
      </div>
      <button type="submit" class="btn btn-primary w-100">Set Password</button>
    </form>
  <?php endif; ?>
</div>
</body>
</html>
