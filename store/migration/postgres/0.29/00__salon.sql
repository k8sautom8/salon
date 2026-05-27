CREATE TABLE salon_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  location_name TEXT NOT NULL DEFAULT 'Kalyan, IN',
  map_lat DOUBLE PRECISION NOT NULL DEFAULT 25.1193,
  map_lng DOUBLE PRECISION NOT NULL DEFAULT 55.3773,
  dest_lat DOUBLE PRECISION NOT NULL DEFAULT 25.0193,
  dest_lng DOUBLE PRECISION NOT NULL DEFAULT 55.3773
);

INSERT INTO salon_profile (id, location_name) VALUES (1, 'Kalyan, IN');

CREATE TABLE salon_service (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  price TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  row_status TEXT NOT NULL DEFAULT 'NORMAL' CHECK (row_status IN ('NORMAL', 'ARCHIVED'))
);

CREATE TABLE salon_worker (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  row_status TEXT NOT NULL DEFAULT 'NORMAL' CHECK (row_status IN ('NORMAL', 'ARCHIVED'))
);

CREATE TABLE salon_appointment (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  service_name TEXT NOT NULL,
  service_price TEXT NOT NULL DEFAULT '',
  worker_name TEXT NOT NULL DEFAULT '',
  slot TEXT NOT NULL,
  appointment_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed',
  created_ts BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT,
  updated_ts BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT
);

CREATE INDEX idx_salon_appointment_user_id ON salon_appointment(user_id);
