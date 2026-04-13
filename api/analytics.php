<?php
// ============================================
// api/analytics.php
// ============================================
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../auth.php';
header('Content-Type: application/json; charset=utf-8');

$action = getAction();

match(true) {
    $action === 'summary'    => anaSummary(),
    $action === 'byCategory' => anaByCategory(),
    $action === 'byStatus'   => anaByStatus(),
    $action === 'timeline'   => anaTimeline(),
    $action === 'overdue'    => anaOverdue(),
    $action === 'activity'   => anaActivity(),
    default => jsonError('Invalid action', 400)
};

function getDateRange(): array {
    $from = cleanDate($_GET['from'] ?? '') ?: date('Y-m-01');
    $to   = cleanDate($_GET['to']   ?? '') ?: date('Y-m-d');
    return [$from, $to];
}

function anaSummary(): never {
    [$from, $to] = getDateRange();
    $db = getDB();

    $stmt = $db->prepare(
        "SELECT
           COUNT(*) as total,
           SUM(status = 'done') as done,
           SUM(status = 'in_progress') as in_progress,
           SUM(status = 'draft') as draft,
           SUM(status = 'review') as review,
           SUM(status = 'cancelled') as cancelled,
           SUM(status != 'done' AND status != 'cancelled' AND due_date < CURDATE()) as overdue
         FROM tasks
         WHERE created_at BETWEEN ? AND DATE_ADD(?, INTERVAL 1 DAY)"
    );
    $stmt->execute([$from, $to]);
    $summary = $stmt->fetch();

    // Completion rate
    $total = (int)$summary['total'];
    $done  = (int)$summary['done'];
    $summary['completion_rate'] = $total > 0 ? round(($done / $total) * 100, 1) : 0;

    // Open problems
    $prob = $db->prepare("SELECT COUNT(*) FROM problems WHERE status IN ('open','in_progress')");
    $prob->execute();
    $summary['open_problems'] = (int)$prob->fetchColumn();

    // Tasks due today
    $today = $db->prepare("SELECT COUNT(*) FROM tasks WHERE due_date = CURDATE() AND status NOT IN ('done','cancelled')");
    $today->execute();
    $summary['due_today'] = (int)$today->fetchColumn();

    jsonSuccess($summary);
}

function anaByCategory(): never {
    [$from, $to] = getDateRange();
    $stmt = getDB()->prepare(
        "SELECT c.name, c.color, c.icon,
                COUNT(t.id) as total,
                SUM(t.status = 'done') as done,
                SUM(t.status = 'in_progress') as in_progress,
                SUM(t.status != 'done' AND t.status != 'cancelled' AND t.due_date < CURDATE()) as overdue
         FROM tasks t
         LEFT JOIN categories c ON t.category_id = c.id
         WHERE t.created_at BETWEEN ? AND DATE_ADD(?, INTERVAL 1 DAY)
         GROUP BY c.id, c.name, c.color, c.icon
         ORDER BY total DESC"
    );
    $stmt->execute([$from, $to]);
    jsonSuccess($stmt->fetchAll());
}

function anaByStatus(): never {
    [$from, $to] = getDateRange();
    $stmt = getDB()->prepare(
        "SELECT status, COUNT(*) as count
         FROM tasks
         WHERE created_at BETWEEN ? AND DATE_ADD(?, INTERVAL 1 DAY)
         GROUP BY status"
    );
    $stmt->execute([$from, $to]);
    jsonSuccess($stmt->fetchAll());
}

function anaTimeline(): never {
    [$from, $to] = getDateRange();

    // Group by week or day depending on range
    $fromDt = new DateTime($from);
    $toDt   = new DateTime($to);
    $diff   = $fromDt->diff($toDt)->days;
    $groupBy = $diff <= 31 ? "DATE(due_date)" : "DATE_FORMAT(due_date, '%Y-%U')";
    $label   = $diff <= 31 ? "DATE(due_date)" : "DATE_FORMAT(due_date, '%Y-%U')";

    $stmt = getDB()->prepare(
        "SELECT {$label} as period,
                COUNT(*) as total,
                SUM(status = 'done') as done,
                SUM(status != 'done' AND status != 'cancelled' AND due_date < CURDATE()) as overdue
         FROM tasks
         WHERE due_date BETWEEN ? AND ?
           AND status != 'cancelled'
         GROUP BY {$groupBy}
         ORDER BY period"
    );
    $stmt->execute([$from, $to]);
    jsonSuccess($stmt->fetchAll());
}

function anaOverdue(): never {
    $stmt = getDB()->prepare(
        "SELECT t.id, t.title, t.due_date, t.priority, t.status,
                c.name as category_name, c.color as category_color,
                DATEDIFF(CURDATE(), t.due_date) as days_overdue,
                (SELECT COUNT(*) FROM problems p WHERE p.task_id=t.id AND p.status != 'resolved') as open_problems
         FROM tasks t
         LEFT JOIN categories c ON t.category_id = c.id
         WHERE t.due_date < CURDATE()
           AND t.status NOT IN ('done','cancelled')
         ORDER BY t.due_date ASC"
    );
    $stmt->execute();
    jsonSuccess($stmt->fetchAll());
}

function anaActivity(): never {
    $limit = min(50, cleanInt($_GET['limit'] ?? 20));
    $stmt  = getDB()->prepare(
        "SELECT a.*, 
                CASE a.entity_type
                    WHEN 'task'    THEN (SELECT title FROM tasks    WHERE id = a.entity_id)
                    WHEN 'subtask' THEN (SELECT title FROM subtasks WHERE id = a.entity_id)
                    WHEN 'problem' THEN (SELECT title FROM problems WHERE id = a.entity_id)
                END as entity_title
         FROM activity_log a
         ORDER BY a.created_at DESC
         LIMIT ?"
    );
    $stmt->execute([$limit]);
    jsonSuccess($stmt->fetchAll());
}
