<?php
// ============================================
// auth.php — Session guard, include di setiap halaman yang butuh login
// ============================================
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

if (empty($_SESSION['user_id'])) {
    // Untuk API: return JSON error
    if (!empty($_SERVER['HTTP_ACCEPT']) && strpos($_SERVER['HTTP_ACCEPT'], 'application/json') !== false) {
        header('Content-Type: application/json');
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'Unauthorized. Silakan login kembali.']);
        exit;
    }
    // Untuk halaman: redirect ke login
    header('Location: ' . str_repeat('../', substr_count($_SERVER['SCRIPT_NAME'], '/', 1) - 1) . 'login.php');
    exit;
}

function currentUser(): array {
    return [
        'id'        => $_SESSION['user_id']   ?? 0,
        'username'  => $_SESSION['username']  ?? '',
        'full_name' => $_SESSION['full_name'] ?? 'Admin',
        'role'      => $_SESSION['role']      ?? 'admin',
    ];
}
