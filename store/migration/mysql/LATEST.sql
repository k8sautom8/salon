-- system_setting
CREATE TABLE `system_setting` (
  `name` VARCHAR(256) NOT NULL PRIMARY KEY,
  `value` LONGTEXT NOT NULL,
  `description` TEXT NOT NULL
);

-- user
CREATE TABLE `user` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `created_ts` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_ts` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `row_status` VARCHAR(256) NOT NULL DEFAULT 'NORMAL',
  `username` VARCHAR(256) NOT NULL UNIQUE,
  `role` VARCHAR(256) NOT NULL DEFAULT 'USER',
  `email` VARCHAR(256) NOT NULL DEFAULT '',
  `nickname` VARCHAR(256) NOT NULL DEFAULT '',
  `password_hash` VARCHAR(256) NOT NULL,
  `avatar_url` LONGTEXT NOT NULL,
  `description` VARCHAR(256) NOT NULL DEFAULT '',
  `phone` VARCHAR(32) NOT NULL DEFAULT ''
);

-- user_setting
CREATE TABLE `user_setting` (
  `user_id` INT NOT NULL,
  `key` VARCHAR(256) NOT NULL,
  `value` LONGTEXT NOT NULL,
  UNIQUE(`user_id`,`key`)
);

-- memo
CREATE TABLE `memo` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `uid` VARCHAR(256) NOT NULL UNIQUE,
  `creator_id` INT NOT NULL,
  `created_ts` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_ts` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `row_status` VARCHAR(256) NOT NULL DEFAULT 'NORMAL',
  `content` TEXT NOT NULL,
  `visibility` VARCHAR(256) NOT NULL DEFAULT 'PRIVATE',
  `pinned` BOOLEAN NOT NULL DEFAULT FALSE,
  `payload` JSON NOT NULL
);

-- memo_relation
CREATE TABLE `memo_relation` (
  `memo_id` INT NOT NULL,
  `related_memo_id` INT NOT NULL,
  `type` VARCHAR(256) NOT NULL,
  UNIQUE(`memo_id`,`related_memo_id`,`type`)
);

-- attachment
CREATE TABLE `attachment` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `uid` VARCHAR(256) NOT NULL UNIQUE,
  `creator_id` INT NOT NULL,
  `created_ts` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_ts` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `filename` TEXT NOT NULL,
  `blob` MEDIUMBLOB,
  `type` VARCHAR(256) NOT NULL DEFAULT '',
  `size` INT NOT NULL DEFAULT '0',
  `memo_id` INT DEFAULT NULL,
  `storage_type` VARCHAR(256) NOT NULL DEFAULT '',
  `reference` TEXT NOT NULL DEFAULT (''),
  `payload` TEXT NOT NULL
);

-- idp
CREATE TABLE `idp` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `uid` VARCHAR(256) NOT NULL UNIQUE,
  `name` TEXT NOT NULL,
  `type` TEXT NOT NULL,
  `identifier_filter` VARCHAR(256) NOT NULL DEFAULT '',
  `config` TEXT NOT NULL
);

-- inbox
CREATE TABLE `inbox` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `created_ts` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `sender_id` INT NOT NULL,
  `receiver_id` INT NOT NULL,
  `status` TEXT NOT NULL,
  `message` TEXT NOT NULL
);

-- reaction
CREATE TABLE `reaction` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `created_ts` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `creator_id` INT NOT NULL,
  `content_id` VARCHAR(256) NOT NULL,
  `reaction_type` VARCHAR(256) NOT NULL,
  UNIQUE(`creator_id`,`content_id`,`reaction_type`)  
);

-- memo_share
CREATE TABLE `memo_share` (
  `id`         INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `uid`        VARCHAR(255) NOT NULL UNIQUE,
  `memo_id`    INT          NOT NULL,
  `creator_id` INT          NOT NULL,
  `created_ts` BIGINT       NOT NULL DEFAULT (UNIX_TIMESTAMP()),
  `expires_ts` BIGINT       DEFAULT NULL,
  FOREIGN KEY (`memo_id`) REFERENCES `memo`(`id`) ON DELETE CASCADE
);

CREATE INDEX `idx_memo_share_memo_id` ON `memo_share`(`memo_id`);

-- user_identity
CREATE TABLE `user_identity` (
  `id`         INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `user_id`    INT          NOT NULL,
  `provider`   VARCHAR(256) NOT NULL,
  `extern_uid` VARCHAR(256) NOT NULL,
  `created_ts` BIGINT       NOT NULL DEFAULT (UNIX_TIMESTAMP()),
  `updated_ts` BIGINT       NOT NULL DEFAULT (UNIX_TIMESTAMP()),
  UNIQUE (`provider`, `extern_uid`),
  UNIQUE (`user_id`, `provider`)
);

CREATE INDEX `idx_user_identity_user_id` ON `user_identity`(`user_id`);

CREATE TABLE `salon_profile` (
  `id` INT NOT NULL PRIMARY KEY,
  `location_name` VARCHAR(256) NOT NULL DEFAULT 'Kalyan, IN',
  `map_lat` DOUBLE NOT NULL DEFAULT 25.1193,
  `map_lng` DOUBLE NOT NULL DEFAULT 55.3773,
  `dest_lat` DOUBLE NOT NULL DEFAULT 25.0193,
  `dest_lng` DOUBLE NOT NULL DEFAULT 55.3773,
  `closed_weekdays` TEXT NOT NULL DEFAULT '[]'
);

INSERT INTO `salon_profile` (`id`, `location_name`) VALUES (1, 'Kalyan, IN');

CREATE TABLE `salon_service` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `uid` VARCHAR(64) NOT NULL UNIQUE,
  `name` VARCHAR(256) NOT NULL,
  `price` VARCHAR(64) NOT NULL DEFAULT '',
  `image_url` TEXT NOT NULL,
  `duration_minutes` INT NOT NULL DEFAULT 60,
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
  `duration_minutes` INT NOT NULL DEFAULT 60,
  `appointment_date` VARCHAR(32) NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'confirmed',
  `created_ts` BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP()),
  `updated_ts` BIGINT NOT NULL DEFAULT (UNIX_TIMESTAMP())
);

CREATE INDEX `idx_salon_appointment_user_id` ON `salon_appointment`(`user_id`);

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

CREATE TABLE `salon_holiday` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `uid` VARCHAR(255) NOT NULL,
  `holiday_date` VARCHAR(10) NOT NULL,
  `label` TEXT NOT NULL,
  `row_status` VARCHAR(16) NOT NULL DEFAULT 'NORMAL',
  `created_ts` BIGINT NOT NULL,
  `updated_ts` BIGINT NOT NULL,
  UNIQUE KEY `uk_salon_holiday_uid` (`uid`),
  UNIQUE KEY `uk_salon_holiday_date` (`holiday_date`)
);

CREATE TABLE `salon_worker_service` (
  `worker_uid` VARCHAR(64) NOT NULL,
  `service_uid` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`worker_uid`, `service_uid`)
);

CREATE INDEX `idx_salon_worker_service_service` ON `salon_worker_service`(`service_uid`);

INSERT INTO `salon_service` (`uid`, `name`, `price`, `image_url`, `sort_order`) VALUES
  ('haircut', 'Haircut', '499', 'https://as2.ftcdn.net/v2/jpg/02/65/48/75/1000_F_265487582_hg1t4uvUI33fhRDTdxVyHTNjv0F5WdX4.jpg', 0),
  ('color', 'Color', '1299', 'https://thumbs.dreamstime.com/b/hairdresser-protective-mask-cutting-hair-curly-african-american-client-beauty-salon-free-space-195792989.jpg', 1),
  ('styling', 'Styling', '799', 'https://www.nextinsurance.com/wp-content/uploads/2018/05/shutterstock_256912663-802x454.jpg', 2),
  ('nail-care', 'Nail Care', '899', 'https://images.unsplash.com/photo-1632345031435-8727f6897d53?w=800&auto=format&fit=crop&q=80', 3),
  ('makeup-service', 'Makeup', '1499', 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&auto=format&fit=crop&q=80', 4),
  ('facial', 'Facial', '999', 'https://thumbs.dreamstime.com/b/beautiful-woman-getting-facial-mask-treatment-beauty-salon-187102678.jpg', 5),
  ('beard-shave-trim', 'Beard Shave/Trim', '399', 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&auto=format&fit=crop&q=80', 6);

INSERT INTO `salon_worker` (`uid`, `name`, `image_url`, `sort_order`) VALUES
  ('sarah', 'Sarah', 'https://as2.ftcdn.net/v2/jpg/02/65/48/75/1000_F_265487582_hg1t4uvUI33fhRDTdxVyHTNjv0F5WdX4.jpg', 0),
  ('james', 'James', 'https://thumbs.dreamstime.com/b/hairdresser-protective-mask-cutting-hair-curly-african-american-client-beauty-salon-free-space-195792989.jpg', 1),
  ('emma', 'Emma', 'https://www.nextinsurance.com/wp-content/uploads/2018/05/shutterstock_256912663-802x454.jpg', 2);

INSERT INTO `salon_worker_service` (`worker_uid`, `service_uid`)
SELECT w.uid, s.uid FROM `salon_worker` w CROSS JOIN `salon_service` s
WHERE w.row_status = 'NORMAL' AND s.row_status = 'NORMAL';
