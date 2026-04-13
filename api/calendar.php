<?php
// ============================================
// api/calendar.php
// ============================================
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../auth.php';
header('Content-Type: application/json; charset=utf-8');

$action = getAction();

match(true) {
    $action === 'events' => calEvents(),
    default => jsonError('Invalid action', 400)
};

function calEvents(): never {
    $from = cleanDate($_GET['from'] ?? date('Y-m-01'));
    $to   = cleanDate($_GET['to']   ?? date('Y-m-t'));

    if (!$from) $from = date('Y-m-01');
    if (!$to)   $to   = date('Y-m-t');

    $db = getDB();

    // Main tasks in range
    $stmt = $db->prepare(
        "SELECT t.id, t.title, t.status, t.priority, t.start_date, t.due_date,
                c.color as category_color, c.name as category_name
         FROM tasks t
         LEFT JOIN categories c ON t.category_id = c.id
         WHERE t.status != 'cancelled'
           AND (
               (t.start_date IS NOT NULL AND t.start_date <= ? AND t.due_date >= ?)
               OR (t.start_date IS NULL AND t.due_date BETWEEN ? AND ?)
           )
         ORDER BY t.due_date"
    );
    $stmt->execute([$to, $from, $from, $to]);
    $tasks = $stmt->fetchAll();

    // Subtasks in range
    $sub = $db->prepare(
        "SELECT s.id, s.title, s.status, s.due_date, s.task_id, t.title as parent_title
         FROM subtasks s
         JOIN tasks t ON s.task_id = t.id
         WHERE s.due_date BETWEEN ? AND ?
           AND s.status != 'done'
         ORDER BY s.due_date"
    );
    $sub->execute([$from, $to]);
    $subtasks = $sub->fetchAll();

    // Format for FullCalendar
    $events = [];

    foreach ($tasks as $t) {
        $color = match($t['status']) {
            'done'        => '#10b981',
            'in_progress' => '#6366f1',
            'review'      => '#f59e0b',
            'draft'       => '#94a3b8',
            default       => $t['category_color'] ?? '#6366f1',
        };

        $event = [
            'id'              => 'task_' . $t['id'],
            'title'           => $t['title'],
            'start'           => $t['start_date'] ?? $t['due_date'],
            'end'             => $t['due_date'],
            'backgroundColor' => $color,
            'borderColor'     => $color,
            'extendedProps'   => [
                'type'          => 'task',
                'taskId'        => $t['id'],
                'status'        => $t['status'],
                'priority'      => $t['priority'],
                'categoryName'  => $t['category_name'],
                'isOverdue'     => isOverdue($t['due_date'], $t['status']),
            ],
        ];

        // FullCalendar needs end to be exclusive for all-day
        if ($t['start_date'] && $t['start_date'] !== $t['due_date']) {
            $endDate = new DateTime($t['due_date']);
            $endDate->modify('+1 day');
            $event['end'] = $endDate->format('Y-m-d');
            $event['allDay'] = true;
        }

        $events[] = $event;
    }

    foreach ($subtasks as $s) {
        $events[] = [
            'id'              => 'sub_' . $s['id'],
            'title'           => '↳ ' . $s['title'],
            'start'           => $s['due_date'],
            'backgroundColor' => '#f97316',
            'borderColor'     => '#f97316',
            'extendedProps'   => [
                'type'        => 'subtask',
                'taskId'      => $s['task_id'],
                'status'      => $s['status'],
                'parentTitle' => $s['parent_title'],
            ],
        ];
    }

    jsonSuccess($events);
}
