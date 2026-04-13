<?php
// ============================================
// login.php
// ============================================
session_start();
require_once __DIR__ . '/config.php';

// Already logged in
if (!empty($_SESSION['user_id'])) {
    header('Location: index.php');
    exit;
}

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username'] ?? '');
    $password = trim($_POST['password'] ?? '');

    if (empty($username) || empty($password)) {
        $error = 'Username dan password wajib diisi.';
    } else {
        try {
            $stmt = getDB()->prepare("SELECT * FROM users WHERE username = ? LIMIT 1");
            $stmt->execute([$username]);
            $user = $stmt->fetch();

            if ($user && password_verify($password, $user['password'])) {
                session_regenerate_id(true);
                $_SESSION['user_id']   = $user['id'];
                $_SESSION['username']  = $user['username'];
                $_SESSION['full_name'] = $user['full_name'];
                $_SESSION['role']      = $user['role'];
                header('Location: index.php');
                exit;
            } else {
                $error = 'Username atau password salah.';
            }
        } catch (Exception $e) {
            $error = 'Terjadi kesalahan sistem.';
        }
    }
}

$appName     = getSetting('app_name', 'Task Manager');
$accentColor = getSetting('accent_color', '#6366f1');
$theme       = getSetting('app_theme', 'light');
?>
<!DOCTYPE html>
<html lang="id" data-theme="<?= $theme ?>">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Login — <?= htmlspecialchars($appName) ?></title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
  :root { --accent: <?= $accentColor ?>; }

  [data-theme="dark"] {
    --bg: #0f1117; --surface: #1a1d2e; --border: #2d3148;
    --text: #f1f5f9; --muted: #94a3b8;
  }
  [data-theme="light"] {
    --bg: #f0f2f8; --surface: #ffffff; --border: #e2e8f0;
    --text: #1a1d2e; --muted: #64748b;
  }

  * { box-sizing: border-box; }
  body {
    font-family: 'Plus Jakarta Sans', sans-serif;
    background: var(--bg);
    color: var(--text);
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    transition: background .2s;
  }

  .login-wrapper {
    width: 100%;
    max-width: 420px;
  }

  .login-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 20px;
    padding: 40px;
    box-shadow: 0 20px 60px rgba(0,0,0,.12);
  }

  .login-brand {
    text-align: center;
    margin-bottom: 32px;
  }

  .brand-icon {
    width: 56px; height: 56px;
    background: var(--accent);
    border-radius: 16px;
    display: inline-flex; align-items: center; justify-content: center;
    color: #fff; font-size: 24px;
    margin-bottom: 12px;
    box-shadow: 0 8px 24px rgba(99,102,241,.3);
  }

  .login-brand h1 { font-size: 22px; font-weight: 800; margin: 0 0 4px; }
  .login-brand p  { color: var(--muted); font-size: 13px; margin: 0; }

  .form-label { font-weight: 600; font-size: 13px; color: var(--muted); margin-bottom: 6px; }

  .form-control {
    background: var(--bg);
    border: 1px solid var(--border);
    color: var(--text);
    border-radius: 10px;
    padding: 10px 14px;
    font-size: 14px;
    transition: all .2s;
  }
  .form-control:focus {
    background: var(--surface);
    border-color: var(--accent);
    box-shadow: 0 0 0 3px rgba(99,102,241,.12);
    color: var(--text);
    outline: none;
  }

  .input-group .form-control { border-radius: 10px 0 0 10px !important; }
  .input-group .btn-toggle-pw {
    background: var(--bg);
    border: 1px solid var(--border);
    border-left: none;
    color: var(--muted);
    border-radius: 0 10px 10px 0;
    padding: 0 14px;
    cursor: pointer;
    transition: all .2s;
  }
  .input-group .btn-toggle-pw:hover { color: var(--accent); }

  .btn-login {
    width: 100%;
    padding: 12px;
    background: var(--accent);
    color: #fff;
    border: none;
    border-radius: 10px;
    font-weight: 700;
    font-size: 14px;
    cursor: pointer;
    transition: all .2s;
    margin-top: 8px;
  }
  .btn-login:hover { opacity: .9; transform: translateY(-1px); box-shadow: 0 6px 20px rgba(99,102,241,.35); }
  .btn-login:active { transform: translateY(0); }

  .alert-error {
    background: #fef2f2;
    border: 1px solid #fecaca;
    color: #b91c1c;
    border-radius: 10px;
    padding: 10px 14px;
    font-size: 13px;
    margin-bottom: 16px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  [data-theme="dark"] .alert-error {
    background: rgba(239,68,68,.1);
    border-color: rgba(239,68,68,.3);
    color: #f87171;
  }

  .login-footer {
    text-align: center;
    margin-top: 20px;
    font-size: 12px;
    color: var(--muted);
  }

  .spinner {
    display: none;
    width: 16px; height: 16px;
    border: 2px solid rgba(255,255,255,.4);
    border-top-color: #fff;
    border-radius: 50%;
    animation: spin .6s linear infinite;
    vertical-align: middle;
    margin-right: 6px;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
</style>
</head>
<body>

<div class="login-wrapper">
  <div class="login-card">
    <div class="login-brand">
      <div class="brand-icon"><i class="fa-solid fa-bolt-lightning"></i></div>
      <h1><?= htmlspecialchars($appName) ?></h1>
      <p>Masuk untuk mengelola task Anda</p>
    </div>

    <?php if ($error): ?>
    <div class="alert-error">
      <i class="fa-solid fa-circle-exclamation"></i>
      <?= htmlspecialchars($error) ?>
    </div>
    <?php endif; ?>

    <form method="POST" id="loginForm">
      <div class="mb-3">
        <label class="form-label">Username</label>
        <input type="text" name="username" class="form-control" placeholder="Masukkan username"
               value="<?= htmlspecialchars($_POST['username'] ?? '') ?>" autofocus required>
      </div>

      <div class="mb-4">
        <label class="form-label">Password</label>
        <div class="input-group">
          <input type="password" name="password" id="passwordField" class="form-control"
                 placeholder="Masukkan password" required>
          <button type="button" class="btn-toggle-pw" onclick="togglePw()">
            <i class="fa-solid fa-eye" id="pwIcon"></i>
          </button>
        </div>
      </div>

      <button type="submit" class="btn-login" id="btnLogin">
        <span class="spinner" id="loginSpinner"></span>
        <i class="fa-solid fa-right-to-bracket me-2" id="loginIcon"></i>
        Masuk
      </button>
    </form>

    <div class="login-footer">
      <i class="fa-solid fa-lock me-1"></i> Akses pribadi — Admin only
    </div>
  </div>
</div>

<script>
function togglePw() {
  const f = document.getElementById('passwordField');
  const i = document.getElementById('pwIcon');
  if (f.type === 'password') {
    f.type = 'text';
    i.className = 'fa-solid fa-eye-slash';
  } else {
    f.type = 'password';
    i.className = 'fa-solid fa-eye';
  }
}

document.getElementById('loginForm').addEventListener('submit', function() {
  document.getElementById('loginSpinner').style.display = 'inline-block';
  document.getElementById('loginIcon').style.display    = 'none';
  document.getElementById('btnLogin').disabled = true;
});
</script>
</body>
</html>
