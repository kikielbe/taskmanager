<?php
// ============================================
// config.php - Core Configuration
// ============================================

define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'taskmanager');
define('DB_CHARSET', 'utf8mb4');

define('APP_VERSION', '1.0.0');
define('BASE_PATH', __DIR__);

// ── PDO Connection (Singleton) ──────────────
function getDB(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ];
        try {
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            jsonError('Database connection failed: ' . $e->getMessage(), 500);
        }
    }
    return $pdo;
}

// ── Settings Helper ─────────────────────────
function getSetting(string $key, string $default = ''): string {
    static $cache = [];
    if (!isset($cache[$key])) {
        try {
            $stmt = getDB()->prepare("SELECT setting_value FROM settings WHERE setting_key = ?");
            $stmt->execute([$key]);
            $row = $stmt->fetch();
            $cache[$key] = $row ? (string)$row['setting_value'] : $default;
        } catch (Exception $e) {
            return $default;
        }
    }
    return $cache[$key];
}

function getAllSettings(): array {
    try {
        $stmt = getDB()->query("SELECT setting_key, setting_value FROM settings");
        $rows = $stmt->fetchAll();
        $result = [];
        foreach ($rows as $row) {
            $result[$row['setting_key']] = $row['setting_value'];
        }
        return $result;
    } catch (Exception $e) {
        return [];
    }
}

// ── JSON Response Helpers ───────────────────
function jsonSuccess(mixed $data = null, string $message = 'Success', int $code = 200): never {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => true,
        'message' => $message,
        'data'    => $data,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

function jsonError(string $message = 'Error', int $code = 400, mixed $data = null): never {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => false,
        'message' => $message,
        'data'    => $data,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// ── Request Helpers ─────────────────────────
function getMethod(): string {
    return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
}

function getAction(): string {
    return trim($_GET['action'] ?? '');
}

function getInput(): array {
    $body = file_get_contents('php://input');
    $json = json_decode($body, true);
    if (is_array($json)) return $json;
    return $_POST;
}

function requireMethod(string ...$methods): void {
    if (!in_array(getMethod(), $methods)) {
        jsonError('Method not allowed', 405);
    }
}

// ── Sanitization ────────────────────────────
function clean(mixed $val): string {
    return htmlspecialchars(strip_tags(trim((string)$val)), ENT_QUOTES, 'UTF-8');
}

function cleanInt(mixed $val): int {
    return (int) filter_var($val, FILTER_SANITIZE_NUMBER_INT);
}

function cleanDate(?string $val): ?string {
    if (empty($val)) return null;
    $d = DateTime::createFromFormat('Y-m-d', $val);
    return ($d && $d->format('Y-m-d') === $val) ? $val : null;
}

// ── Activity Logger ──────────────────────────
function logActivity(string $type, int $id, string $action, string $desc = ''): void {
    try {
        $stmt = getDB()->prepare(
            "INSERT INTO activity_log (entity_type, entity_id, action, description) VALUES (?,?,?,?)"
        );
        $stmt->execute([$type, $id, $action, $desc]);
    } catch (Exception $e) {
        // Silent fail - log shouldn't break app
    }
}

// ── Telegram Notification ────────────────────
function sendTelegram(string $message): bool {
    $token  = getSetting('telegram_bot_token');
    $chatId = getSetting('telegram_chat_id');
    if (empty($token) || empty($chatId)) return false;

    $url  = "https://api.telegram.org/bot{$token}/sendMessage";
    $data = ['chat_id' => $chatId, 'text' => $message, 'parse_mode' => 'HTML'];

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => http_build_query($data),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 10,
        CURLOPT_SSL_VERIFYPEER => false,
    ]);
    $response = curl_exec($ch);
    $error    = curl_error($ch);
    curl_close($ch);

    if ($error) return false;
    $result = json_decode($response, true);
    return isset($result['ok']) && $result['ok'] === true;
}

// ── Date Helpers ─────────────────────────────
function formatDate(?string $date, string $format = 'd M Y'): string {
    if (empty($date)) return '-';
    try {
        return (new DateTime($date))->format($format);
    } catch (Exception $e) {
        return $date;
    }
}

function isOverdue(?string $dueDate, string $status = ''): bool {
    if (empty($dueDate) || in_array($status, ['done', 'cancelled'])) return false;
    return strtotime($dueDate) < strtotime(date('Y-m-d'));
}

function daysUntilDue(?string $dueDate): ?int {
    if (empty($dueDate)) return null;
    $now = new DateTime(date('Y-m-d'));
    $due = new DateTime($dueDate);
    $diff = $now->diff($due);
    return $diff->invert ? -$diff->days : $diff->days;
}

// ── Pagination Helper ─────────────────────────
function paginate(int $total, int $page, int $perPage): array {
    $totalPages = (int) ceil($total / $perPage);
    return [
        'total'       => $total,
        'per_page'    => $perPage,
        'current'     => $page,
        'total_pages' => $totalPages,
        'offset'      => ($page - 1) * $perPage,
        'has_next'    => $page < $totalPages,
        'has_prev'    => $page > 1,
    ];
}

// ── Timezone ─────────────────────────────────
$tz = getSetting('timezone', 'Asia/Jakarta');
date_default_timezone_set($tz ?: 'Asia/Jakarta');
