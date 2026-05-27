ALTER TABLE `salon_profile` ADD COLUMN `closed_weekdays` TEXT NOT NULL DEFAULT '[]';

ALTER TABLE `salon_service` ADD COLUMN `duration_minutes` INT NOT NULL DEFAULT 60;

ALTER TABLE `salon_appointment` ADD COLUMN `duration_minutes` INT NOT NULL DEFAULT 60;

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
