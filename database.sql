-- ============================================
-- TASK MANAGER v2 - DATABASE SCHEMA
-- ============================================
CREATE DATABASE IF NOT EXISTS taskmanager CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE taskmanager;

-- ============================================
-- USERS (Login System)
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) DEFAULT 'Admin',
    role VARCHAR(20) DEFAULT 'admin',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
-- Default: username=admin | password=admin123
INSERT INTO users (username, password, full_name, role) VALUES
('admin', '$2y$10$YourHashHere', 'Administrator', 'admin');

-- ============================================
-- CATEGORIES
-- ============================================
CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    color VARCHAR(7) DEFAULT '#6366f1',
    icon VARCHAR(50) DEFAULT 'fa-tag',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
INSERT INTO categories (name, color, icon) VALUES
('Content Planning','#6366f1','fa-calendar-alt'),
('Scripting','#f59e0b','fa-pen-nib'),
('Video Editing','#ec4899','fa-film'),
('Riset Produk','#10b981','fa-search'),
('Web Development','#3b82f6','fa-code'),
('Social Media','#f97316','fa-share-alt'),
('Affiliate','#8b5cf6','fa-link'),
('Lainnya','#6b7280','fa-ellipsis-h');

-- ============================================
-- TASKS - + field pic
-- ============================================
CREATE TABLE IF NOT EXISTS tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    pic VARCHAR(100) DEFAULT NULL,
    category_id INT,
    priority ENUM('low','medium','high','urgent') DEFAULT 'medium',
    status ENUM('draft','in_progress','review','done','cancelled') DEFAULT 'draft',
    start_date DATE,
    due_date DATE NOT NULL,
    completed_at TIMESTAMP NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================
-- SUBTASKS - + field pic
-- ============================================
CREATE TABLE IF NOT EXISTS subtasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    task_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    pic VARCHAR(100) DEFAULT NULL,
    status ENUM('todo','in_progress','done') DEFAULT 'todo',
    start_date DATE,
    due_date DATE,
    completed_at TIMESTAMP NULL,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================
-- PROBLEMS - + field resolve_note
-- ============================================
CREATE TABLE IF NOT EXISTS problems (
    id INT AUTO_INCREMENT PRIMARY KEY,
    task_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    impact ENUM('low','medium','high','critical') DEFAULT 'medium',
    action_plan TEXT,
    action_deadline DATE,
    status ENUM('open','in_progress','resolved','ignored') DEFAULT 'open',
    resolve_note TEXT DEFAULT NULL,
    resolved_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================
-- SETTINGS
-- ============================================
CREATE TABLE IF NOT EXISTS settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
INSERT INTO settings (setting_key, setting_value) VALUES
('app_name','Task Manager'),
('app_theme','light'),
('accent_color','#6366f1'),
('telegram_bot_token',''),
('telegram_chat_id',''),
('telegram_notify_overdue','1'),
('telegram_notify_reminder','1'),
('reminder_days_before','1'),
('date_format','d M Y'),
('timezone','Asia/Jakarta');

-- ============================================
-- ACTIVITY LOG
-- ============================================
CREATE TABLE IF NOT EXISTS activity_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    entity_type ENUM('task','subtask','problem') NOT NULL,
    entity_id INT NOT NULL,
    action VARCHAR(50) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Indexes
CREATE INDEX idx_tasks_status    ON tasks(status);
CREATE INDEX idx_tasks_due_date  ON tasks(due_date);
CREATE INDEX idx_tasks_category  ON tasks(category_id);
CREATE INDEX idx_subtasks_task   ON subtasks(task_id);
CREATE INDEX idx_problems_task   ON problems(task_id);
CREATE INDEX idx_problems_status ON problems(status);
CREATE INDEX idx_activity_entity ON activity_log(entity_type, entity_id);

-- ============================================
-- MIGRATION dari v1 (jalankan manual jika upgrade):
-- ALTER TABLE tasks ADD COLUMN pic VARCHAR(100) DEFAULT NULL AFTER description;
-- ALTER TABLE subtasks ADD COLUMN pic VARCHAR(100) DEFAULT NULL AFTER description;
-- ALTER TABLE problems ADD COLUMN resolve_note TEXT DEFAULT NULL AFTER status;
-- Buat tabel users manual (lihat definisi di atas)
-- ============================================
