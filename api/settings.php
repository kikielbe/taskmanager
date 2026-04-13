<?php
// ============================================
// api/settings.php
// ============================================
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../auth.php';
header('Content-Type: application/json; charset=utf-8');

$action = getAction();
$method = getMethod();

match(true) {
    $action === 'get'          && $method === 'GET'  => settingsGet(),
    $action === 'save'         && $method === 'POST' => settingsSave(),
    $action === 'test_telegram'&& $method === 'POST' => testTelegram(),
    $action === 'categories'   && $method === 'GET'  => catList(),
    $action === 'cat_save'     && $method === 'POST' => catSave(),
    $action === 'cat_delete'   && $method === 'POST' => catDelete(),
    $action === 'send_reminders'&& $method === 'POST'=> sendReminders(),
    default => jsonError('Invalid action', 400)
};

function settingsGet(): never {
    jsonSuccess(getAllSettings());
}

function settingsSave(): never {
    $data    = getInput();
    $allowed = [
        'app_name','app_theme','accent_color',
        'telegram_bot_token','telegram_chat_id',
        'telegram_notify_overdue','telegram_notify_reminder',
        'reminder_days_before','date_format','timezone'
    ];

    $db   = getDB();
    $stmt = $db->prepare("INSERT INTO settings (setting_key, setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=?");

    foreach ($allowed as $key) {
        if (array_key_exists($key, $data)) {
            $val = clean((string)$data[$key]);
            $stmt->execute([$key, $val, $val]);
        }
    }

    jsonSuccess(null, 'Settings saved');
}

function testTelegram(): never {
    $data  = getInput();
    $token = clean($data['token'] ?? getSetting('telegram_bot_token'));
    $chatId= clean($data['chat_id'] ?? getSetting('telegram_chat_id'));

    if (empty($token) || empty($chatId)) {
        jsonError('Bot token and Chat ID are required');
    }

    $url  = "https://api.telegram.org/bot{$token}/sendMessage";
    $post = ['chat_id' => $chatId, 'text' => "✅ Task Manager: Koneksi Telegram berhasil!", 'parse_mode' => 'HTML'];

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => http_build_query($post),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 10,
        CURLOPT_SSL_VERIFYPEER => false,
    ]);
    $response = curl_exec($ch);
    $error    = curl_error($ch);
    curl_close($ch);

    if ($error) jsonError('CURL Error: ' . $error);

    $result = json_decode($response, true);
    if (isset($result['ok']) && $result['ok']) {
        jsonSuccess(null, 'Test message sent successfully!');
    } else {
        jsonError('Telegram Error: ' . ($result['description'] ?? 'Unknown error'));
    }
}

function catList(): never {
    $stmt = getDB()->query("SELECT * FROM categories ORDER BY name");
    jsonSuccess($stmt->fetchAll());
}

function catSave(): never {
    $data  = getInput();
    $name  = clean($data['name'] ?? '');
    $color = clean($data['color'] ?? '#6366f1');
    $icon  = clean($data['icon']  ?? 'fa-tag');

    if (!$name) jsonError('Category name required');

    $db = getDB();
    if (!empty($data['id'])) {
        $id = cleanInt($data['id']);
        $db->prepare("UPDATE categories SET name=?, color=?, icon=? WHERE id=?")->execute([$name, $color, $icon, $id]);
        jsonSuccess(['id' => $id], 'Category updated');
    } else {
        $db->prepare("INSERT INTO categories (name, color, icon) VALUES (?,?,?)")->execute([$name, $color, $icon]);
        jsonSuccess(['id' => (int)$db->lastInsertId()], 'Category created', 201);
    }
}

function catDelete(): never {
    $data = getInput();
    $id   = cleanInt($data['id'] ?? 0);
    if (!$id) jsonError('ID required');

    // Set tasks with this category to null
    getDB()->prepare("UPDATE tasks SET category_id=NULL WHERE category_id=?")->execute([$id]);
    getDB()->prepare("DELETE FROM categories WHERE id=?")->execute([$id]);
    jsonSuccess(null, 'Category deleted');
}

function sendReminders(): never {
    if (getSetting('telegram_notify_reminder') !== '1') {
        jsonSuccess(null, 'Reminder notifications disabled');
    }

    $days = max(1, (int) getSetting('reminder_days_before', '1'));
    $db   = getDB();

    $stmt = $db->prepare(
        "SELECT t.id, t.title, t.due_date, t.priority
         FROM tasks t
         WHERE t.status NOT IN ('done','cancelled')
           AND t.due_date = DATE_ADD(CURDATE(), INTERVAL ? DAY)"
    );
    $stmt->execute([$days]);
    $tasks = $stmt->fetchAll();

    $sent = 0;
    foreach ($tasks as $task) {
        $msg = "⏰ <b>Reminder Task</b>\n"
             . "📋 {$task['title']}\n"
             . "📅 Due: " . formatDate($task['due_date']) . "\n"
             . "🎯 Priority: " . strtoupper($task['priority']);
        if (sendTelegram($msg)) $sent++;
    }

    // Overdue tasks
    if (getSetting('telegram_notify_overdue') === '1') {
        $overdue = $db->prepare(
            "SELECT id, title, due_date FROM tasks
             WHERE status NOT IN ('done','cancelled') AND due_date < CURDATE()"
        );
        $overdue->execute();
        $overdues = $overdue->fetchAll();

        foreach ($overdues as $task) {
            $days_late = abs(daysUntilDue($task['due_date']));
            $msg = "🚨 <b>Task Overdue!</b>\n"
                 . "📋 {$task['title']}\n"
                 . "📅 Was due: " . formatDate($task['due_date']) . "\n"
                 . "⏱ {$days_late} hari terlambat";
            if (sendTelegram($msg)) $sent++;
        }
    }

    jsonSuccess(['sent' => $sent], "{$sent} reminder(s) sent");
}
