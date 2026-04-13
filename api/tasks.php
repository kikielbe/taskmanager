<?php
// ============================================
// api/tasks.php
// ============================================
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../auth.php';
header('Content-Type: application/json; charset=utf-8');

$action = getAction();
$method = getMethod();

match(true) {
    $action === 'list'   && $method === 'GET'    => taskList(),
    $action === 'get'    && $method === 'GET'    => taskGet(),
    $action === 'create' && $method === 'POST'   => taskCreate(),
    $action === 'update' && $method === 'POST'   => taskUpdate(),
    $action === 'delete' && $method === 'POST'   => taskDelete(),
    $action === 'status' && $method === 'POST'   => taskStatus(),
    default => jsonError('Invalid action', 400)
};

// ── LIST ─────────────────────────────────────
function taskList(): never {
    $db = getDB();

    $where  = ['1=1'];
    $params = [];

    // Filters
    if (!empty($_GET['status'])) {
        $where[] = 't.status = ?';
        $params[] = clean($_GET['status']);
    }
    if (!empty($_GET['category_id'])) {
        $where[] = 't.category_id = ?';
        $params[] = cleanInt($_GET['category_id']);
    }
    if (!empty($_GET['priority'])) {
        $where[] = 't.priority = ?';
        $params[] = clean($_GET['priority']);
    }
    if (!empty($_GET['search'])) {
        $where[] = 't.title LIKE ?';
        $params[] = '%' . clean($_GET['search']) . '%';
    }
    if (!empty($_GET['due_from'])) {
        $where[] = 't.due_date >= ?';
        $params[] = cleanDate($_GET['due_from']);
    }
    if (!empty($_GET['due_to'])) {
        $where[] = 't.due_date <= ?';
        $params[] = cleanDate($_GET['due_to']);
    }

    $whereStr = implode(' AND ', $where);
    $sort     = in_array($_GET['sort'] ?? '', ['due_date','created_at','title','priority'])
                ? clean($_GET['sort']) : 'due_date';
    $dir      = ($_GET['dir'] ?? 'asc') === 'desc' ? 'DESC' : 'ASC';

    // Count
    $countStmt = $db->prepare("SELECT COUNT(*) FROM tasks t WHERE {$whereStr}");
    $countStmt->execute($params);
    $total = (int) $countStmt->fetchColumn();

    $page    = max(1, cleanInt($_GET['page'] ?? 1));
    $perPage = min(100, max(5, cleanInt($_GET['per_page'] ?? 20)));
    $paging  = paginate($total, $page, $perPage);

    $sql = "SELECT t.*, c.name as category_name, c.color as category_color, c.icon as category_icon,
                   (SELECT COUNT(*) FROM subtasks s WHERE s.task_id = t.id) as subtask_count,
                   (SELECT COUNT(*) FROM subtasks s WHERE s.task_id = t.id AND s.status = 'done') as subtask_done,
                   (SELECT COUNT(*) FROM problems p WHERE p.task_id = t.id AND p.status != 'resolved') as open_problems
            FROM tasks t
            LEFT JOIN categories c ON t.category_id = c.id
            WHERE {$whereStr}
            ORDER BY t.{$sort} {$dir}
            LIMIT ? OFFSET ?";

    $params[] = $perPage;
    $params[] = $paging['offset'];

    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $tasks = $stmt->fetchAll();

    // Enrich
    foreach ($tasks as &$task) {
        $task['is_overdue']    = isOverdue($task['due_date'], $task['status']);
        $task['days_until_due'] = daysUntilDue($task['due_date']);
        $task['progress']      = $task['subtask_count'] > 0
            ? round(($task['subtask_done'] / $task['subtask_count']) * 100)
            : ($task['status'] === 'done' ? 100 : 0);
    }

    jsonSuccess(['tasks' => $tasks, 'pagination' => $paging]);
}

// ── GET SINGLE ────────────────────────────────
function taskGet(): never {
    $id = cleanInt($_GET['id'] ?? 0);
    if (!$id) jsonError('ID required');

    $db = getDB();
    $stmt = $db->prepare(
        "SELECT t.*, c.name as category_name, c.color as category_color, c.icon as category_icon
         FROM tasks t
         LEFT JOIN categories c ON t.category_id = c.id
         WHERE t.id = ?"
    );
    $stmt->execute([$id]);
    $task = $stmt->fetch();
    if (!$task) jsonError('Task not found', 404);

    // Subtasks
    $sub = $db->prepare("SELECT * FROM subtasks WHERE task_id = ? ORDER BY sort_order, created_at");
    $sub->execute([$id]);
    $task['subtasks'] = $sub->fetchAll();

    // Problems
    $prob = $db->prepare("SELECT * FROM problems WHERE task_id = ? ORDER BY created_at DESC");
    $prob->execute([$id]);
    $task['problems'] = $prob->fetchAll();

    $task['is_overdue']    = isOverdue($task['due_date'], $task['status']);
    $task['days_until_due'] = daysUntilDue($task['due_date']);

    $doneCount = 0;
    foreach ($task['subtasks'] as $s) {
        if ($s['status'] === 'done') $doneCount++;
    }
    $total = count($task['subtasks']);
    $task['progress'] = $total > 0
        ? round(($doneCount / $total) * 100)
        : ($task['status'] === 'done' ? 100 : 0);

    jsonSuccess($task);
}

// ── CREATE ────────────────────────────────────
function taskCreate(): never {
    requireMethod('POST');
    $data = getInput();

    $title    = clean($data['title'] ?? '');
    $dueDate  = cleanDate($data['due_date'] ?? '');

    if (empty($title))   jsonError('Title is required');
    if (empty($dueDate)) jsonError('Due date is required');

    $db = getDB();
    $stmt = $db->prepare(
        "INSERT INTO tasks (title, description, pic, category_id, priority, status, start_date, due_date, notes)
         VALUES (?,?,?,?,?,?,?,?,?)"
    );
    $stmt->execute([
        $title,
        clean($data['description'] ?? ''),
        clean($data['pic'] ?? ''),
        $data['category_id'] ? cleanInt($data['category_id']) : null,
        in_array($data['priority'] ?? '', ['low','medium','high','urgent']) ? $data['priority'] : 'medium',
        in_array($data['status']   ?? '', ['draft','in_progress','review','done','cancelled']) ? $data['status'] : 'draft',
        cleanDate($data['start_date'] ?? ''),
        $dueDate,
        clean($data['notes'] ?? ''),
    ]);

    $id = (int) $db->lastInsertId();
    logActivity('task', $id, 'created', "Task \"{$title}\" created");

    // Return full task
    $_GET['id'] = $id;
    $getStmt = $db->prepare("SELECT t.*, c.name as category_name, c.color as category_color FROM tasks t LEFT JOIN categories c ON t.category_id = c.id WHERE t.id = ?");
    $getStmt->execute([$id]);
    $task = $getStmt->fetch();

    jsonSuccess($task, 'Task created successfully', 201);
}

// ── UPDATE ────────────────────────────────────
function taskUpdate(): never {
    requireMethod('POST');
    $data = getInput();
    $id   = cleanInt($data['id'] ?? 0);
    if (!$id) jsonError('ID required');

    $db = getDB();
    $check = $db->prepare("SELECT id FROM tasks WHERE id = ?");
    $check->execute([$id]);
    if (!$check->fetch()) jsonError('Task not found', 404);

    $title    = clean($data['title'] ?? '');
    $dueDate  = cleanDate($data['due_date'] ?? '');
    if (empty($title))   jsonError('Title is required');
    if (empty($dueDate)) jsonError('Due date is required');

    $newStatus = in_array($data['status'] ?? '', ['draft','in_progress','review','done','cancelled'])
                 ? $data['status'] : 'draft';
    $completedAt = $newStatus === 'done' ? date('Y-m-d H:i:s') : null;

    $stmt = $db->prepare(
        "UPDATE tasks SET title=?, description=?, pic=?, category_id=?, priority=?, status=?,
         start_date=?, due_date=?, notes=?, completed_at=?, updated_at=NOW()
         WHERE id=?"
    );
    $stmt->execute([
        $title,
        clean($data['description'] ?? ''),
        clean($data['pic'] ?? ''),
        $data['category_id'] ? cleanInt($data['category_id']) : null,
        in_array($data['priority'] ?? '', ['low','medium','high','urgent']) ? $data['priority'] : 'medium',
        $newStatus,
        cleanDate($data['start_date'] ?? ''),
        $dueDate,
        clean($data['notes'] ?? ''),
        $completedAt,
        $id,
    ]);

    logActivity('task', $id, 'updated', "Task \"{$title}\" updated");
    jsonSuccess(['id' => $id], 'Task updated successfully');
}

// ── DELETE ────────────────────────────────────
function taskDelete(): never {
    requireMethod('POST');
    $data = getInput();
    $id   = cleanInt($data['id'] ?? 0);
    if (!$id) jsonError('ID required');

    $db = getDB();
    $check = $db->prepare("SELECT title FROM tasks WHERE id = ?");
    $check->execute([$id]);
    $task = $check->fetch();
    if (!$task) jsonError('Task not found', 404);

    $db->prepare("DELETE FROM tasks WHERE id = ?")->execute([$id]);
    logActivity('task', $id, 'deleted', "Task \"{$task['title']}\" deleted");
    jsonSuccess(null, 'Task deleted successfully');
}

// ── QUICK STATUS UPDATE ───────────────────────
function taskStatus(): never {
    requireMethod('POST');
    $data   = getInput();
    $id     = cleanInt($data['id'] ?? 0);
    $status = clean($data['status'] ?? '');

    if (!$id) jsonError('ID required');
    if (!in_array($status, ['draft','in_progress','review','done','cancelled'])) {
        jsonError('Invalid status');
    }

    $db = getDB();
    $completedAt = $status === 'done' ? date('Y-m-d H:i:s') : null;
    $stmt = $db->prepare("UPDATE tasks SET status=?, completed_at=?, updated_at=NOW() WHERE id=?");
    $stmt->execute([$status, $completedAt, $id]);

    logActivity('task', $id, 'status_changed', "Status changed to {$status}");
    jsonSuccess(['id' => $id, 'status' => $status], 'Status updated');
}
