CREATE TABLE `salon_worker_service` (
  `worker_uid` VARCHAR(64) NOT NULL,
  `service_uid` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`worker_uid`, `service_uid`)
);

CREATE INDEX `idx_salon_worker_service_service` ON `salon_worker_service`(`service_uid`);

INSERT INTO `salon_worker_service` (`worker_uid`, `service_uid`)
SELECT w.uid, s.uid
FROM `salon_worker` w
CROSS JOIN `salon_service` s
WHERE w.row_status = 'NORMAL' AND s.row_status = 'NORMAL';
