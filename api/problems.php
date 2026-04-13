<?php
// api/problems.php
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../auth.php';
header('Content-Type: application/json; charset=utf-8');

$action = getAction();
$method = getMethod();

match(true) {
    $action === 'list'    && $method === 'GET'  => probList(),
    $action === 'create'  && $method === 'POST' => probCreate(),
    $action === 'update'  && $method === 'POST' => probUpdate(),
    $action === 'delete'  && $method === 'POST' => probDelete(),
    $action === 'resolve' && $method === 'POST' => probResolve(),
    default => jsonError('Invalid action', 400)
};

function probList(): never {
    $db = getDB(); $where = ['1=1']; $params = [];
    if (!empty($_GET['task_id'])) { $where[] = 'p.task_id = ?'; $params[] = cleanInt($_GET['task_id']); }
    if (!empty($_GET['status']))  { $where[] = 'p.status = ?';  $params[] = clean($_GET['status']); }
    if (!empty($_GET['impact']))  { $where[] = 'p.impact = ?';  $params[] = clean($_GET['impact']); }
    $whereStr = implode(' AND ', $where);
    $stmt = $db->prepare(
        "SELECT p.*, t.title as task_title, t.due_date as task_due_date
         FROM problems p JOIN tasks t ON p.task_id = t.id
         WHERE {$whereStr}
         ORDER BY
           CASE p.status WHEN 'open' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END,
           CASE p.impact WHEN 'critical' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
           p.created_at DESC"
    );
    $stmt->execute($params);
    jsonSuccess($stmt->fetchAll());
}

function probCreate(): never {
    $data   = getInput();
    $taskId = cleanInt($data['task_id'] ?? 0);
    $title  = clean($data['title'] ?? '');
    $desc   = clean($data['description'] ?? '');
    if (!$taskId) jsonError('task_id required');
    if (!$title)  jsonError('Title required');
    if (!$desc)   jsonError('Description required');

    $stmt = getDB()->prepare(
        "INSERT INTO problems (task_id, title, description, impact, action_plan, action_deadline, status)
         VALUES (?,?,?,?,?,?,'open')"
    );
    $stmt->execute([
        $taskId, $title, $desc,
        in_array($data['impact'] ?? '', ['low','medium','high','critical']) ? $data['impact'] : 'medium',
        clean($data['action_plan'] ?? ''),
        cleanDate($data['action_deadline'] ?? ''),
    ]);

    $id = (int) getDB()->lastInsertId();

    if (getSetting('telegram_notify_overdue') === '1') {
        $t = getDB()->prepare("SELECT title FROM tasks WHERE id=?");
        $t->execute([$taskId]);
        $task = $t->fetch();
        sendTelegram("⚠️ <b>Problem Baru!</b>\nTask: " . ($task['title'] ?? '-') . "\nProblem: {$title}\nImpact: " . strtoupper($data['impact'] ?? 'medium'));
    }

    logActivity('problem', $id, 'created', "Problem \"{$title}\" logged");
    jsonSuccess(['id' => $id], 'Problem logged', 201);
}

function probUpdate(): never {
    $data  = getInput();
    $id    = cleanInt($data['id'] ?? 0);
    $title = clean($data['title'] ?? '');
    if (!$id)    jsonError('ID required');
    if (!$title) jsonError('Title required');

    $check = getDB()->prepare("SELECT id FROM problems WHERE id=?");
    $check->execute([$id]);
    if (!$check->fetch()) jsonError('Problem not found', 404);

    $status     = in_array($data['status'] ?? '', ['open','in_progress','resolved','ignored']) ? $data['status'] : 'open';
    $resolvedAt = $status === 'resolved' ? date('Y-m-d H:i:s') : null;

    $stmt = getDB()->prepare(
        "UPDATE problems SET title=?, description=?, impact=?, action_plan=?, action_deadline=?,
         status=?, resolve_note=?, resolved_at=?, updated_at=NOW() WHERE id=?"
    );
    $stmt->execute([
        $title, clean($data['description'] ?? ''),
        in_array($data['impact'] ?? '', ['low','medium','high','critical']) ? $data['impact'] : 'medium',
        clean($data['action_plan'] ?? ''),
        cleanDate($data['action_deadline'] ?? ''),
        $status, clean($data['resolve_note'] ?? ''), $resolvedAt, $id,
    ]);

    logActivity('problem', $id, 'updated', "Problem \"{$title}\" updated");
    jsonSuccess(['id' => $id], 'Problem updated');
}

function probDelete(): never {
    $data = getInput();
    $id   = cleanInt($data['id'] ?? 0);
    if (!$id) jsonError('ID required');
    getDB()->prepare("DELETE FROM problems WHERE id=?")->execute([$id]);
    logActivity('problem', $id, 'deleted', 'Problem deleted');
    jsonSuccess(null, 'Problem deleted');
}

function probResolve(): never {
    $data        = getInput();
    $id          = cleanInt($data['id'] ?? 0);
    $resolveNote = clean($data['resolve_note'] ?? '');
    if (!$id) jsonError('ID required');

    getDB()->prepare(
        "UPDATE problems SET status='resolved', resolve_note=?, resolved_at=NOW(), updated_at=NOW() WHERE id=?"
    )->execute([$resolveNote, $id]);

    logActivity('problem', $id, 'resolved', 'Problem resolved');
    jsonSuccess(['id' => $id], 'Problem resolved');
}
