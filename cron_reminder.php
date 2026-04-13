<?php
// ============================================
// cron_reminder.php
// Jalankan via cron job setiap hari jam 08:00:
//   0 8 * * * php /path/to/taskmanager/cron_reminder.php
// ============================================

define('CRON_MODE', true);
require_once __DIR__ . '/config.php';

$tz = getSetting('timezone', 'Asia/Jakarta');
date_default_timezone_set($tz);

echo "[" . date('Y-m-d H:i:s') . "] Task Manager Reminder Cron Started\n";

$db        = getDB();
$sent      = 0;
$errors    = 0;
$days      = max(1, (int) getSetting('reminder_days_before', '1'));
$notifyRem = getSetting('telegram_notify_reminder', '1') === '1';
$notifyOvd = getSetting('telegram_notify_overdue',  '1') === '1';

// ── Upcoming Deadline Reminders ───────────────
if ($notifyRem) {
    $stmt = $db->prepare(
        "SELECT t.id, t.title, t.due_date, t.priority, c.name as category_name
         FROM tasks t
         LEFT JOIN categories c ON t.category_id = c.id
         WHERE t.status NOT IN ('done','cancelled')
           AND t.due_date = DATE_ADD(CURDATE(), INTERVAL ? DAY)"
    );
    $stmt->execute([$days]);
    $upcoming = $stmt->fetchAll();

    if (!empty($upcoming)) {
        $lines = "⏰ <b>Reminder: Task Jatuh Tempo {$days} Hari Lagi</b>\n\n";
        foreach ($upcoming as $t) {
            $lines .= "📋 <b>{$t['title']}</b>\n";
            $lines .= "   📅 Due: " . formatDate($t['due_date']) . "\n";
            $lines .= "   🎯 Prioritas: " . strtoupper($t['priority']) . "\n";
            if ($t['category_name']) $lines .= "   🏷 Kategori: {$t['category_name']}\n";
            $lines .= "\n";
        }
        if (sendTelegram($lines)) {
            $sent++;
            echo "[OK] Sent upcoming reminders for " . count($upcoming) . " task(s)\n";
        } else {
            $errors++;
            echo "[ERR] Failed to send upcoming reminders\n";
        }
    } else {
        echo "[INFO] No tasks due in {$days} day(s)\n";
    }
}

// ── Overdue Notifications ────────────────────
if ($notifyOvd) {
    $stmt = $db->prepare(
        "SELECT t.id, t.title, t.due_date, t.priority,
                DATEDIFF(CURDATE(), t.due_date) as days_overdue,
                c.name as category_name
         FROM tasks t
         LEFT JOIN categories c ON t.category_id = c.id
         WHERE t.status NOT IN ('done','cancelled')
           AND t.due_date < CURDATE()
         ORDER BY t.due_date ASC"
    );
    $stmt->execute();
    $overdues = $stmt->fetchAll();

    if (!empty($overdues)) {
        $lines = "🚨 <b>Task Overdue - Perlu Perhatian!</b>\n\n";
        foreach ($overdues as $t) {
            $lines .= "🔴 <b>{$t['title']}</b>\n";
            $lines .= "   📅 Seharusnya: " . formatDate($t['due_date']) . "\n";
            $lines .= "   ⏱ Terlambat: <b>{$t['days_overdue']} hari</b>\n";
            $lines .= "   🎯 Prioritas: " . strtoupper($t['priority']) . "\n\n";
        }
        $lines .= "Total: " . count($overdues) . " task overdue";

        if (sendTelegram($lines)) {
            $sent++;
            echo "[OK] Sent overdue alert for " . count($overdues) . " task(s)\n";
        } else {
            $errors++;
            echo "[ERR] Failed to send overdue alert\n";
        }
    } else {
        echo "[INFO] No overdue tasks\n";
    }
}

// ── Summary ───────────────────────────────────
$stmt = $db->prepare(
    "SELECT
       SUM(status='in_progress') as in_progress,
       SUM(status='draft') as draft,
       SUM(status NOT IN ('done','cancelled') AND due_date = CURDATE()) as due_today
     FROM tasks"
);
$stmt->execute();
$summary = $stmt->fetch();

if ($summary['due_today'] > 0) {
    $msg = "📊 <b>Summary Hari Ini</b>\n\n"
         . "📌 In Progress: {$summary['in_progress']}\n"
         . "📝 Draft: {$summary['draft']}\n"
         . "⚡ Due Today: <b>{$summary['due_today']}</b>";
    sendTelegram($msg);
}

echo "\n[" . date('Y-m-d H:i:s') . "] Done. Sent: {$sent}, Errors: {$errors}\n";
