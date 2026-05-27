ALTER TABLE salon_profile ADD COLUMN closed_weekdays TEXT NOT NULL DEFAULT '[]';

ALTER TABLE salon_service ADD COLUMN duration_minutes INTEGER NOT NULL DEFAULT 60;

ALTER TABLE salon_appointment ADD COLUMN duration_minutes INTEGER NOT NULL DEFAULT 60;

CREATE TABLE salon_holiday (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uid TEXT NOT NULL UNIQUE,
  holiday_date TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL DEFAULT '',
  row_status TEXT NOT NULL CHECK (row_status IN ('NORMAL', 'ARCHIVED')) DEFAULT 'NORMAL',
  created_ts BIGINT NOT NULL DEFAULT (strftime('%s', 'now')),
  updated_ts BIGINT NOT NULL DEFAULT (strftime('%s', 'now'))
);

CREATE INDEX idx_salon_holiday_date ON salon_holiday(holiday_date);
