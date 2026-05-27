CREATE TABLE salon_rota (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uid TEXT NOT NULL UNIQUE,
  worker_name TEXT NOT NULL,
  last_bookable_date TEXT NOT NULL DEFAULT '',
  absent_start_date TEXT NOT NULL,
  absent_end_date TEXT NOT NULL,
  cover_worker_name TEXT NOT NULL DEFAULT '',
  cover_start_date TEXT NOT NULL DEFAULT '',
  cover_end_date TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_ts BIGINT NOT NULL DEFAULT (strftime('%s', 'now')),
  updated_ts BIGINT NOT NULL DEFAULT (strftime('%s', 'now')),
  row_status TEXT NOT NULL CHECK (row_status IN ('NORMAL', 'ARCHIVED')) DEFAULT 'NORMAL'
);

CREATE INDEX idx_salon_rota_worker ON salon_rota(worker_name);
