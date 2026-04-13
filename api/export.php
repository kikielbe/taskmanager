<?php
// ============================================
// api/export.php
// ============================================
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../auth.php';

$action = getAction();
$format = clean($_GET['format'] ?? 'csv');

match(true) {
    $action === 'tasks'    => exportTasks($format),
    $action === 'problems' => exportProblems($format),
    default => die('Invalid export action')
};

function exportTasks(string $format): never {
    $db   = getDB();
    $from = cleanDate($_GET['from'] ?? '') ?: '2020-01-01';
    $to   = cleanDate($_GET['to']   ?? '') ?: date('Y-12-31');

    $stmt = $db->prepare(
        "SELECT t.id, t.title, t.description, c.name as category, t.priority, t.status,
                t.start_date, t.due_date, t.completed_at, t.notes,
                (SELECT COUNT(*) FROM subtasks s WHERE s.task_id = t.id) as subtask_count,
                (SELECT COUNT(*) FROM subtasks s WHERE s.task_id = t.id AND s.status = 'done') as subtask_done,
                (SELECT COUNT(*) FROM problems p WHERE p.task_id = t.id AND p.status != 'resolved') as open_problems
         FROM tasks t
         LEFT JOIN categories c ON t.category_id = c.id
         WHERE t.created_at BETWEEN ? AND DATE_ADD(?, INTERVAL 1 DAY)
         ORDER BY t.due_date"
    );
    $stmt->execute([$from, $to]);
    $tasks = $stmt->fetchAll();

    $headers = ['ID','Title','Description','Category','Priority','Status',
                'Start Date','Due Date','Completed At','Notes',
                'Subtasks Total','Subtasks Done','Open Problems','Is Overdue'];

    $rows = [];
    foreach ($tasks as $t) {
        $rows[] = [
            $t['id'],
            $t['title'],
            $t['description'],
            $t['category'] ?? 'Uncategorized',
            strtoupper($t['priority']),
            strtoupper($t['status']),
            $t['start_date'] ?? '',
            $t['due_date'],
            $t['completed_at'] ?? '',
            $t['notes'],
            $t['subtask_count'],
            $t['subtask_done'],
            $t['open_problems'],
            isOverdue($t['due_date'], $t['status']) ? 'YES' : 'NO',
        ];
    }

    outputFile('tasks_export_' . date('Ymd'), $headers, $rows, $format);
}

function exportProblems(string $format): never {
    $stmt = getDB()->prepare(
        "SELECT p.id, t.title as task_title, p.title, p.description, p.impact,
                p.action_plan, p.action_deadline, p.status, p.created_at, p.resolved_at
         FROM problems p
         JOIN tasks t ON p.task_id = t.id
         ORDER BY p.created_at DESC"
    );
    $stmt->execute();
    $rows_raw = $stmt->fetchAll();

    $headers = ['ID','Task','Problem Title','Description','Impact','Action Plan','Action Deadline','Status','Created At','Resolved At'];
    $rows = [];
    foreach ($rows_raw as $r) {
        $rows[] = array_values($r);
    }

    outputFile('problems_export_' . date('Ymd'), $headers, $rows, $format);
}

function outputFile(string $filename, array $headers, array $rows, string $format): never {
    if ($format === 'excel') {
        // Simple XLSX via CSV with BOM for Excel compatibility
        header('Content-Type: application/vnd.ms-excel; charset=utf-8');
        header("Content-Disposition: attachment; filename=\"{$filename}.xls\"");
        header('Cache-Control: max-age=0');
        echo "\xEF\xBB\xBF"; // UTF-8 BOM
    } else {
        header('Content-Type: text/csv; charset=utf-8');
        header("Content-Disposition: attachment; filename=\"{$filename}.csv\"");
        echo "\xEF\xBB\xBF";
    }

    $out = fopen('php://output', 'w');
    fputcsv($out, $headers);
    foreach ($rows as $row) {
        fputcsv($out, $row);
    }
    fclose($out);
    exit;
}
