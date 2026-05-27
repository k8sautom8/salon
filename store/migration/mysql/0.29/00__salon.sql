CREATE TABLE `salon_profile` (
  `id` INT NOT NULL PRIMARY KEY CHECK (`id` = 1),
  `location_name` VARCHAR(256) NOT NULL DEFAULT 'Kalyan, IN',
  `map_lat` DOUBLE NOT NULL DEFAULT 25.1193,
  `map_lng` DOUBLE NOT NULL DEFAULT 55.3773,
  `dest_lat` DOUBLE NOT NULL DEFAULT 25.0193,
  `dest_lng` DOUBLE NOT NULL DEFAULT 55.3773
);

INSERT INTO `salon_profile` (`id`, `location_name`) VALUES (1, 'Kalyan, IN');

CREATE TABLE `salon_service` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `uid` VARCHAR(64) NOT NULL UNIQUE,
  `name` VARCHAR(256) NOT NULL,
  `price` VARCHAR(64) NOT NULL DEFAULT '',
  `image_url` TEXT NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `row_status` VARCHAR(16) NOT NULL DEFAULT 'NORMAL'
);

CREATE TABLE `salon_worker` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `uid` VARCHAR(64) NOT NULL UNIQUE,
  `name` VARCHAR(256) NOT NULL,
  `image_url` TEXT NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `row_status` VARCHAR(16) NOT NULL DEFAULT 'NORMAL'
);

CREATE TABLE `salon_appointment` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `uid` VARCHAR(64) NOT NULL UNIQUE,
  `user_id` INT NOT NULL,
  `service_name` VARCHAR(256) NOT NULL,
  `service_price` VARCHAR(64) NOT NULL DEFAULT '',
  `worker_name` VARCHAR(256) NOT NULL DEFAULT '',
  `slot` VARCHAR(64) NOT NULL,
  `appointment_date` VARCHAR(32) NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'confirmed',
  `created_ts` BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP()),
  `updated_ts` BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP())
);

CREATE INDEX `idx_salon_appointment_user_id` ON `salon_appointment`(`user_id`);
