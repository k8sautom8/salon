CREATE TABLE `salon_rota` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `uid` VARCHAR(64) NOT NULL UNIQUE,
  `worker_name` VARCHAR(256) NOT NULL,
  `last_bookable_date` VARCHAR(32) NOT NULL DEFAULT '',
  `absent_start_date` VARCHAR(32) NOT NULL,
  `absent_end_date` VARCHAR(32) NOT NULL,
  `cover_worker_name` VARCHAR(256) NOT NULL DEFAULT '',
  `cover_start_date` VARCHAR(32) NOT NULL DEFAULT '',
  `cover_end_date` VARCHAR(32) NOT NULL DEFAULT '',
  `note` TEXT NOT NULL DEFAULT '',
  `created_ts` BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP()),
  `updated_ts` BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP()),
  `row_status` VARCHAR(16) NOT NULL DEFAULT 'NORMAL'
);

CREATE INDEX `idx_salon_rota_worker` ON `salon_rota`(`worker_name`);
