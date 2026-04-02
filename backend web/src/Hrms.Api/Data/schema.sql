-- HRMS SQLite schema (mapping luongduan.md §4)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY NOT NULL,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS job_positions (
  id TEXT PRIMARY KEY NOT NULL,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  level INTEGER,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS employees (
  id TEXT PRIMARY KEY NOT NULL,
  employee_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  avatar_file_id TEXT,
  avatar_url TEXT,
  date_of_birth TEXT,
  gender TEXT,
  national_id TEXT,
  phone TEXT,
  email_personal TEXT,
  address TEXT,
  department_id TEXT NOT NULL,
  job_position_id TEXT NOT NULL,
  hire_date TEXT,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (department_id) REFERENCES departments(id),
  FOREIGN KEY (job_position_id) REFERENCES job_positions(id)
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  employee_id TEXT,
  role TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (employee_id) REFERENCES employees(id)
);

CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY NOT NULL,
  original_name TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  uploaded_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (uploaded_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS employee_qualifications (
  id TEXT PRIMARY KEY NOT NULL,
  employee_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  detail TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS employee_files (
  id TEXT PRIMARY KEY NOT NULL,
  employee_id TEXT NOT NULL,
  file_id TEXT,
  category TEXT NOT NULL,
  title TEXT,
  note TEXT,
  contract_type TEXT,
  start_date TEXT,
  end_date TEXT,
  base_salary TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (file_id) REFERENCES files(id)
);

CREATE TABLE IF NOT EXISTS attendance_records (
  id TEXT PRIMARY KEY NOT NULL,
  employee_id TEXT NOT NULL,
  work_date TEXT NOT NULL,
  check_in_at TEXT,
  check_out_at TEXT,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  UNIQUE (employee_id, work_date)
);

CREATE TABLE IF NOT EXISTS payroll_entries (
  id TEXT PRIMARY KEY NOT NULL,
  employee_id TEXT NOT NULL,
  period_code TEXT NOT NULL,
  pay_date TEXT,
  base_salary TEXT NOT NULL,
  allowance TEXT NOT NULL,
  bonus TEXT NOT NULL,
  penalty TEXT NOT NULL,
  deduction TEXT NOT NULL,
  net_salary TEXT NOT NULL,
  note TEXT,
  is_locked INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  UNIQUE (employee_id, period_code)
);

-- employees: xóa NV sẽ cascade qualifications, employee_files, attendance, payroll (theo luongduan)

CREATE INDEX IF NOT EXISTS ix_employees_department ON employees(department_id);
CREATE INDEX IF NOT EXISTS ix_employees_status ON employees(status);
CREATE INDEX IF NOT EXISTS ix_attendance_emp_date ON attendance_records(employee_id, work_date);
CREATE INDEX IF NOT EXISTS ix_payroll_period ON payroll_entries(period_code);
CREATE INDEX IF NOT EXISTS ix_employee_files_cat ON employee_files(employee_id, category);
