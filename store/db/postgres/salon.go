package postgres

import (
	"context"
	"database/sql"
	"errors"
	"strings"
	"time"

	"github.com/usememos/memos/store"
)

func (d *DB) GetSalonProfile(ctx context.Context) (*store.SalonProfile, error) {
	var closedWeekdaysJSON string
	row := d.db.QueryRowContext(ctx, `
		SELECT location_name, map_lat, map_lng, dest_lat, dest_lng, closed_weekdays
		FROM salon_profile
		WHERE id = 1`,
	)
	profile := &store.SalonProfile{}
	if err := row.Scan(
		&profile.LocationName,
		&profile.MapLatitude,
		&profile.MapLongitude,
		&profile.DestinationLatitude,
		&profile.DestinationLongitude,
		&closedWeekdaysJSON,
	); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return &store.SalonProfile{LocationName: "Kalyan, IN"}, nil
		}
		return nil, err
	}
	profile.ClosedWeekdays = store.DecodeSalonClosedWeekdaysJSON(closedWeekdaysJSON)
	return profile, nil
}

func (d *DB) UpdateSalonProfile(ctx context.Context, profile *store.SalonProfile) (*store.SalonProfile, error) {
	_, err := d.db.ExecContext(ctx, `
		UPDATE salon_profile
		SET location_name = $1, map_lat = $2, map_lng = $3, dest_lat = $4, dest_lng = $5, closed_weekdays = $6
		WHERE id = 1`,
		profile.LocationName,
		profile.MapLatitude,
		profile.MapLongitude,
		profile.DestinationLatitude,
		profile.DestinationLongitude,
		store.EncodeSalonClosedWeekdaysJSON(profile.ClosedWeekdays),
	)
	if err != nil {
		return nil, err
	}
	return d.GetSalonProfile(ctx)
}

func (d *DB) ListSalonCatalogServices(ctx context.Context) ([]*store.SalonCatalogService, error) {
	rows, err := d.db.QueryContext(ctx, `
		SELECT id, uid, name, price, image_url, duration_minutes, sort_order
		FROM salon_service
		WHERE row_status = 'NORMAL'
		ORDER BY sort_order ASC, id ASC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanSalonServices(rows)
}

func (d *DB) GetSalonCatalogService(ctx context.Context, find *store.FindSalonCatalogService) (*store.SalonCatalogService, error) {
	if find.UID == nil {
		return nil, errors.New("uid is required")
	}
	row := d.db.QueryRowContext(ctx, `
		SELECT id, uid, name, price, image_url, duration_minutes, sort_order
		FROM salon_service
		WHERE uid = $1 AND row_status = 'NORMAL'`,
		*find.UID,
	)
	item := &store.SalonCatalogService{}
	if err := row.Scan(&item.ID, &item.UID, &item.Name, &item.Price, &item.ImageURL, &item.DurationMinutes, &item.SortOrder); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, nil
		}
		return nil, err
	}
	return item, nil
}

func (d *DB) NextSalonCatalogServiceSortOrder(ctx context.Context) (int32, error) {
	row := d.db.QueryRowContext(ctx, `SELECT COALESCE(MAX(sort_order), -1) + 1 FROM salon_service`)
	var sortOrder int32
	if err := row.Scan(&sortOrder); err != nil {
		return 0, err
	}
	return sortOrder, nil
}

func (d *DB) CreateSalonCatalogService(ctx context.Context, create *store.SalonCatalogService) (*store.SalonCatalogService, error) {
	if err := d.db.QueryRowContext(ctx, `
		INSERT INTO salon_service (uid, name, price, image_url, duration_minutes, sort_order)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id`,
		create.UID, create.Name, create.Price, create.ImageURL, create.DurationMinutes, create.SortOrder,
	).Scan(&create.ID); err != nil {
		return nil, err
	}
	return create, nil
}

func (d *DB) UpdateSalonCatalogService(ctx context.Context, update *store.UpdateSalonCatalogService) error {
	set, args := []string{}, []any{}
	if update.Name != nil {
		set, args = append(set, "name = "+placeholder(len(args)+1)), append(args, *update.Name)
	}
	if update.Price != nil {
		set, args = append(set, "price = "+placeholder(len(args)+1)), append(args, *update.Price)
	}
	if update.ImageURL != nil {
		set, args = append(set, "image_url = "+placeholder(len(args)+1)), append(args, *update.ImageURL)
	}
	if update.DurationMinutes != nil {
		set, args = append(set, "duration_minutes = "+placeholder(len(args)+1)), append(args, *update.DurationMinutes)
	}
	if update.SortOrder != nil {
		set, args = append(set, "sort_order = "+placeholder(len(args)+1)), append(args, *update.SortOrder)
	}
	if len(set) == 0 {
		return nil
	}
	args = append(args, update.UID)
	_, err := d.db.ExecContext(ctx, `UPDATE salon_service SET `+strings.Join(set, ", ")+` WHERE uid = `+placeholder(len(args))+` AND row_status = 'NORMAL'`, args...)
	return err
}

func (d *DB) DeleteSalonCatalogService(ctx context.Context, uid string) error {
	_, err := d.db.ExecContext(ctx, `UPDATE salon_service SET row_status = 'ARCHIVED' WHERE uid = $1`, uid)
	return err
}

func (d *DB) ListSalonCatalogWorkers(ctx context.Context) ([]*store.SalonCatalogWorker, error) {
	rows, err := d.db.QueryContext(ctx, `
		SELECT id, uid, name, image_url, sort_order
		FROM salon_worker
		WHERE row_status = 'NORMAL'
		ORDER BY sort_order ASC, id ASC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanSalonWorkers(rows)
}

func (d *DB) GetSalonCatalogWorker(ctx context.Context, find *store.FindSalonCatalogWorker) (*store.SalonCatalogWorker, error) {
	if find.UID == nil {
		return nil, errors.New("uid is required")
	}
	row := d.db.QueryRowContext(ctx, `
		SELECT id, uid, name, image_url, sort_order
		FROM salon_worker
		WHERE uid = $1 AND row_status = 'NORMAL'`,
		*find.UID,
	)
	item := &store.SalonCatalogWorker{}
	if err := row.Scan(&item.ID, &item.UID, &item.Name, &item.ImageURL, &item.SortOrder); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, nil
		}
		return nil, err
	}
	return item, nil
}

func (d *DB) NextSalonCatalogWorkerSortOrder(ctx context.Context) (int32, error) {
	row := d.db.QueryRowContext(ctx, `SELECT COALESCE(MAX(sort_order), -1) + 1 FROM salon_worker`)
	var sortOrder int32
	if err := row.Scan(&sortOrder); err != nil {
		return 0, err
	}
	return sortOrder, nil
}

func (d *DB) CreateSalonCatalogWorker(ctx context.Context, create *store.SalonCatalogWorker) (*store.SalonCatalogWorker, error) {
	if err := d.db.QueryRowContext(ctx, `
		INSERT INTO salon_worker (uid, name, image_url, sort_order)
		VALUES ($1, $2, $3, $4)
		RETURNING id`,
		create.UID, create.Name, create.ImageURL, create.SortOrder,
	).Scan(&create.ID); err != nil {
		return nil, err
	}
	return create, nil
}

func (d *DB) UpdateSalonCatalogWorker(ctx context.Context, update *store.UpdateSalonCatalogWorker) error {
	set, args := []string{}, []any{}
	if update.Name != nil {
		set, args = append(set, "name = "+placeholder(len(args)+1)), append(args, *update.Name)
	}
	if update.ImageURL != nil {
		set, args = append(set, "image_url = "+placeholder(len(args)+1)), append(args, *update.ImageURL)
	}
	if update.SortOrder != nil {
		set, args = append(set, "sort_order = "+placeholder(len(args)+1)), append(args, *update.SortOrder)
	}
	if len(set) == 0 {
		return nil
	}
	args = append(args, update.UID)
	_, err := d.db.ExecContext(ctx, `UPDATE salon_worker SET `+strings.Join(set, ", ")+` WHERE uid = `+placeholder(len(args))+` AND row_status = 'NORMAL'`, args...)
	return err
}

func (d *DB) DeleteSalonCatalogWorker(ctx context.Context, uid string) error {
	_, err := d.db.ExecContext(ctx, `UPDATE salon_worker SET row_status = 'ARCHIVED' WHERE uid = $1`, uid)
	return err
}

func (d *DB) CreateSalonAppointment(ctx context.Context, create *store.SalonAppointment) (*store.SalonAppointment, error) {
	args := []any{
		create.UID,
		create.UserID,
		create.ServiceName,
		create.ServicePrice,
		create.WorkerName,
		create.Slot,
		create.DurationMinutes,
		create.AppointmentDate,
		create.Status,
	}
	stmt := `INSERT INTO salon_appointment (uid, user_id, service_name, service_price, worker_name, slot, duration_minutes, appointment_date, status)
		VALUES (` + placeholders(len(args)) + `) RETURNING id, created_ts, updated_ts`
	if err := d.db.QueryRowContext(ctx, stmt, args...).Scan(&create.ID, &create.CreatedTs, &create.UpdatedTs); err != nil {
		return nil, err
	}
	return create, nil
}

func (d *DB) ListSalonAppointments(ctx context.Context, find *store.FindSalonAppointment) ([]*store.SalonAppointment, error) {
	where, args := []string{"TRUE"}, []any{}
	if find.ID != nil {
		where, args = append(where, "id = "+placeholder(len(args)+1)), append(args, *find.ID)
	}
	if find.UID != nil {
		where, args = append(where, "uid = "+placeholder(len(args)+1)), append(args, *find.UID)
	}
	if find.UserID != nil {
		where, args = append(where, "user_id = "+placeholder(len(args)+1)), append(args, *find.UserID)
	}
	if find.AppointmentDate != nil {
		where, args = append(where, "appointment_date = "+placeholder(len(args)+1)), append(args, *find.AppointmentDate)
	}
	if find.Slot != nil {
		where, args = append(where, "slot = "+placeholder(len(args)+1)), append(args, *find.Slot)
	}
	if find.WorkerName != nil {
		where, args = append(where, "worker_name = "+placeholder(len(args)+1)), append(args, *find.WorkerName)
	}
	if find.ActiveOnly {
		where = append(where, "status != 'cancelled'")
	}

	rows, err := d.db.QueryContext(ctx, `
		SELECT id, uid, user_id, service_name, service_price, worker_name, slot, duration_minutes, appointment_date, status, created_ts, updated_ts
		FROM salon_appointment
		WHERE `+strings.Join(where, " AND ")+`
		ORDER BY appointment_date DESC, id DESC`,
		args...,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanSalonAppointments(rows)
}

func (d *DB) GetSalonAppointment(ctx context.Context, find *store.FindSalonAppointment) (*store.SalonAppointment, error) {
	list, err := d.ListSalonAppointments(ctx, find)
	if err != nil {
		return nil, err
	}
	if len(list) == 0 {
		return nil, nil
	}
	return list[0], nil
}

func (d *DB) UpdateSalonAppointment(ctx context.Context, update *store.UpdateSalonAppointment) error {
	set, args := []string{}, []any{}
	if update.Status != nil {
		set, args = append(set, "status = "+placeholder(len(args)+1)), append(args, *update.Status)
	}
	if update.ServiceName != nil {
		set, args = append(set, "service_name = "+placeholder(len(args)+1)), append(args, *update.ServiceName)
	}
	if update.ServicePrice != nil {
		set, args = append(set, "service_price = "+placeholder(len(args)+1)), append(args, *update.ServicePrice)
	}
	if update.WorkerName != nil {
		set, args = append(set, "worker_name = "+placeholder(len(args)+1)), append(args, *update.WorkerName)
	}
	if update.Slot != nil {
		set, args = append(set, "slot = "+placeholder(len(args)+1)), append(args, *update.Slot)
	}
	if update.DurationMinutes != nil {
		set, args = append(set, "duration_minutes = "+placeholder(len(args)+1)), append(args, *update.DurationMinutes)
	}
	if update.AppointmentDate != nil {
		set, args = append(set, "appointment_date = "+placeholder(len(args)+1)), append(args, *update.AppointmentDate)
	}
	if len(set) == 0 {
		return nil
	}
	set = append(set, "updated_ts = "+placeholder(len(args)+1))
	args = append(args, time.Now().Unix(), update.ID)
	_, err := d.db.ExecContext(ctx, `UPDATE salon_appointment SET `+strings.Join(set, ", ")+` WHERE id = `+placeholder(len(args)), args...)
	return err
}

func scanSalonServices(rows *sql.Rows) ([]*store.SalonCatalogService, error) {
	list := []*store.SalonCatalogService{}
	for rows.Next() {
		item := &store.SalonCatalogService{}
		if err := rows.Scan(&item.ID, &item.UID, &item.Name, &item.Price, &item.ImageURL, &item.DurationMinutes, &item.SortOrder); err != nil {
			return nil, err
		}
		list = append(list, item)
	}
	return list, rows.Err()
}

func scanSalonWorkers(rows *sql.Rows) ([]*store.SalonCatalogWorker, error) {
	list := []*store.SalonCatalogWorker{}
	for rows.Next() {
		item := &store.SalonCatalogWorker{}
		if err := rows.Scan(&item.ID, &item.UID, &item.Name, &item.ImageURL, &item.SortOrder); err != nil {
			return nil, err
		}
		list = append(list, item)
	}
	return list, rows.Err()
}

func scanSalonAppointments(rows *sql.Rows) ([]*store.SalonAppointment, error) {
	list := []*store.SalonAppointment{}
	for rows.Next() {
		item := &store.SalonAppointment{}
		if err := rows.Scan(
			&item.ID,
			&item.UID,
			&item.UserID,
			&item.ServiceName,
			&item.ServicePrice,
			&item.WorkerName,
			&item.Slot,
			&item.DurationMinutes,
			&item.AppointmentDate,
			&item.Status,
			&item.CreatedTs,
			&item.UpdatedTs,
		); err != nil {
			return nil, err
		}
		list = append(list, item)
	}
	return list, rows.Err()
}
