<?php
// api/subtasks.php
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../auth.php';
header('Content-Type: application/json; charset=utf-8');

$action = getAction();
$method = getMethod();

match(true) {
    $action === 'list'    && $method === 'GET'  => subList(),
    $action === 'create'  && $method === 'POST' => subCreate(),
    $action === 'update'  && $method === 'POST' => subUpdate(),
    $action === 'delete'  && $method === 'POST' => subDelete(),
    $action === 'status'  && $method === 'POST' => subStatus(),
    $action === 'reorder' && $method === 'POST' => subReorder(),
    default => jsonError('Invalid action', 400)
};

function subList(): never {
    $taskId = cleanInt($_GET['task_id'] ?? 0);
    if (!$taskId) jsonError('task_id required');
    $stmt = getDB()->prepare("SELECT * FROM subtasks WHERE task_id = ? ORDER BY sort_order, created_at");
    $stmt->execute([$taskId]);
    $subs = $stmt->fetchAll();
    foreach ($subs as &$s) { $s['is_overdue'] = isOverdue($s['due_date'], $s['status']); }
    jsonSuccess($subs);
}

function subCreate(): never {
    $data   = getInput();
    $taskId = cleanInt($data['task_id'] ?? 0);
    $title  = clean($data['title'] ?? '');
    if (!$taskId) jsonError('task_id required');
    if (!$title)  jsonError('Title required');

    $check = getDB()->prepare("SELECT id FROM tasks WHERE id = ?");
    $check->execute([$taskId]);
    if (!$check->fetch()) jsonError('Parent task not found', 404);

    $maxOrder = getDB()->prepare("SELECT COALESCE(MAX(sort_order),0)+1 FROM subtasks WHERE task_id=?");
    $maxOrder->execute([$taskId]);
    $order = (int)$maxOrder->fetchColumn();

    $stmt = getDB()->prepare(
        "INSERT INTO subtasks (task_id, title, description, pic, status, start_date, due_date, sort_order)
         VALUES (?,?,?,?,?,?,?,?)"
    );
    $stmt->execute([
        $taskId, $title,
        clean($data['description'] ?? ''),
        clean($data['pic'] ?? ''),
        in_array($data['status'] ?? '', ['todo','in_progress','done']) ? $data['status'] : 'todo',
        cleanDate($data['start_date'] ?? ''),
        cleanDate($data['due_date']   ?? ''),
        $order,
    ]);

    $id = (int) getDB()->lastInsertId();
    logActivity('subtask', $id, 'created', "Subtask \"{$title}\" created");
    jsonSuccess(['id' => $id], 'Subtask created', 201);
}

function subUpdate(): never {
    $data  = getInput();
    $id    = cleanInt($data['id'] ?? 0);
    $title = clean($data['title'] ?? '');
    if (!$id)    jsonError('ID required');
    if (!$title) jsonError('Title required');

    $newStatus   = in_array($data['status'] ?? '', ['todo','in_progress','done']) ? $data['status'] : 'todo';
    $completedAt = $newStatus === 'done' ? date('Y-m-d H:i:s') : null;

    $stmt = getDB()->prepare(
        "UPDATE subtasks SET title=?, description=?, pic=?, status=?, start_date=?, due_date=?, completed_at=?, updated_at=NOW()
         WHERE id=?"
    );
    $stmt->execute([
        $title, clean($data['description'] ?? ''), clean($data['pic'] ?? ''),
        $newStatus, cleanDate($data['start_date'] ?? ''), cleanDate($data['due_date'] ?? ''),
        $completedAt, $id,
    ]);

    logActivity('subtask', $id, 'updated', "Subtask \"{$title}\" updated");
    jsonSuccess(['id' => $id], 'Subtask updated');
}

function subDelete(): never {
    $data = getInput();
    $id   = cleanInt($data['id'] ?? 0);
    if (!$id) jsonError('ID required');
    getDB()->prepare("DELETE FROM subtasks WHERE id=?")->execute([$id]);
    logActivity('subtask', $id, 'deleted', "Subtask deleted");
    jsonSuccess(null, 'Subtask deleted');
}

function subStatus(): never {
    $data   = getInput();
    $id     = cleanInt($data['id'] ?? 0);
    $status = clean($data['status'] ?? '');
    if (!$id || !in_array($status, ['todo','in_progress','done'])) jsonError('Invalid data');

    $completedAt = $status === 'done' ? date('Y-m-d H:i:s') : null;
    getDB()->prepare("UPDATE subtasks SET status=?, completed_at=?, updated_at=NOW() WHERE id=?")
           ->execute([$status, $completedAt, $id]);

    $sub = getDB()->prepare("SELECT task_id FROM subtasks WHERE id=?");
    $sub->execute([$id]);
    $row = $sub->fetch();
    if ($row) {
        $countQ = getDB()->prepare("SELECT COUNT(*) as total, SUM(status='done') as done FROM subtasks WHERE task_id=?");
        $countQ->execute([$row['task_id']]);
        $counts = $countQ->fetch();
        if ($counts['total'] > 0 && $counts['done'] == $counts['total']) {
            getDB()->prepare("UPDATE tasks SET status='done', completed_at=NOW() WHERE id=? AND status != 'cancelled'")->execute([$row['task_id']]);
        }
    }
    jsonSuccess(['id' => $id, 'status' => $status], 'Status updated');
}

function subReorder(): never {
    $data  = getInput();
    $items = $data['items'] ?? [];
    if (!is_array($items)) jsonError('Invalid data');
    $stmt = getDB()->prepare("UPDATE subtasks SET sort_order=? WHERE id=?");
    foreach ($items as $i => $itemId) { $stmt->execute([$i, cleanInt($itemId)]); }
    jsonSuccess(null, 'Reordered');
}
