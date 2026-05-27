package postgres

import (
	"context"

	"github.com/usememos/memos/store"
)

func (d *DB) ListSalonCatalogServicesForWorker(ctx context.Context, workerUID string) ([]*store.SalonCatalogService, error) {
	rows, err := d.db.QueryContext(ctx, `
		SELECT s.id, s.uid, s.name, s.price, s.image_url, s.duration_minutes, s.sort_order
		FROM salon_service s
		INNER JOIN salon_worker_service ws ON ws.service_uid = s.uid
		WHERE ws.worker_uid = $1 AND s.row_status = 'NORMAL'
		ORDER BY s.sort_order ASC, s.id ASC`,
		workerUID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanSalonServices(rows)
}

func (d *DB) ListSalonWorkerServiceUIDs(ctx context.Context, workerUID string) ([]string, error) {
	rows, err := d.db.QueryContext(ctx, `
		SELECT service_uid FROM salon_worker_service WHERE worker_uid = $1 ORDER BY service_uid`,
		workerUID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	uids := []string{}
	for rows.Next() {
		var uid string
		if err := rows.Scan(&uid); err != nil {
			return nil, err
		}
		uids = append(uids, uid)
	}
	return uids, rows.Err()
}

func (d *DB) SetSalonWorkerServices(ctx context.Context, workerUID string, serviceUIDs []string) error {
	if err := d.DeleteSalonWorkerServicesByWorker(ctx, workerUID); err != nil {
		return err
	}
	for _, serviceUID := range serviceUIDs {
		if serviceUID == "" {
			continue
		}
		if _, err := d.db.ExecContext(ctx,
			`INSERT INTO salon_worker_service (worker_uid, service_uid) VALUES ($1, $2)`,
			workerUID, serviceUID,
		); err != nil {
			return err
		}
	}
	return nil
}

func (d *DB) DeleteSalonWorkerServicesByWorker(ctx context.Context, workerUID string) error {
	_, err := d.db.ExecContext(ctx, `DELETE FROM salon_worker_service WHERE worker_uid = $1`, workerUID)
	return err
}

func (d *DB) DeleteSalonWorkerServicesByService(ctx context.Context, serviceUID string) error {
	_, err := d.db.ExecContext(ctx, `DELETE FROM salon_worker_service WHERE service_uid = $1`, serviceUID)
	return err
}
