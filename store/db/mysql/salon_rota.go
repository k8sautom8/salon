package mysql

import (
	"context"
	"database/sql"
	"strings"
	"time"

	"github.com/usememos/memos/store"
)

func (d *DB) ListSalonRotaEntries(ctx context.Context, find *store.FindSalonRotaEntry) ([]*store.SalonRotaEntry, error) {
	where, args := []string{"row_status = 'NORMAL'"}, []any{}
	if find.UID != nil {
		where, args = append(where, "uid = ?"), append(args, *find.UID)
	}
	if find.WorkerName != nil {
		where, args = append(where, "worker_name = ?"), append(args, *find.WorkerName)
	}
	if find.BlocksWorkerOnDate != nil && find.WorkerName != nil {
		date := *find.BlocksWorkerOnDate
		where = append(where, `(
			(last_bookable_date != '' AND ? > last_bookable_date) OR
			(? >= absent_start_date AND ? <= absent_end_date)
		)`)
		args = append(args, date, date, date)
	}

	rows, err := d.db.QueryContext(ctx, `
		SELECT id, uid, worker_name, last_bookable_date, absent_start_date, absent_end_date,
			cover_worker_name, cover_start_date, cover_end_date, note, created_ts, updated_ts
		FROM salon_rota
		WHERE `+strings.Join(where, " AND ")+`
		ORDER BY absent_start_date DESC, id DESC`,
		args...,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanSalonRotaEntries(rows)
}

func (d *DB) GetSalonRotaEntry(ctx context.Context, find *store.FindSalonRotaEntry) (*store.SalonRotaEntry, error) {
	list, err := d.ListSalonRotaEntries(ctx, find)
	if err != nil {
		return nil, err
	}
	if len(list) == 0 {
		return nil, nil
	}
	return list[0], nil
}

func (d *DB) CreateSalonRotaEntry(ctx context.Context, create *store.SalonRotaEntry) (*store.SalonRotaEntry, error) {
	stmt := `INSERT INTO salon_rota (
			uid, worker_name, last_bookable_date, absent_start_date, absent_end_date,
			cover_worker_name, cover_start_date, cover_end_date, note
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
	result, err := d.db.ExecContext(ctx, stmt,
		create.UID,
		create.WorkerName,
		create.LastBookableDate,
		create.AbsentStartDate,
		create.AbsentEndDate,
		create.CoverWorkerName,
		create.CoverStartDate,
		create.CoverEndDate,
		create.Note,
	)
	if err != nil {
		return nil, err
	}
	if _, err := result.LastInsertId(); err != nil {
		return nil, err
	}
	return d.GetSalonRotaEntry(ctx, &store.FindSalonRotaEntry{UID: &create.UID})
}

func (d *DB) UpdateSalonRotaEntry(ctx context.Context, update *store.UpdateSalonRotaEntry) error {
	set, args := []string{}, []any{}
	if update.WorkerName != nil {
		set, args = append(set, "worker_name = ?"), append(args, *update.WorkerName)
	}
	if update.LastBookableDate != nil {
		set, args = append(set, "last_bookable_date = ?"), append(args, *update.LastBookableDate)
	}
	if update.AbsentStartDate != nil {
		set, args = append(set, "absent_start_date = ?"), append(args, *update.AbsentStartDate)
	}
	if update.AbsentEndDate != nil {
		set, args = append(set, "absent_end_date = ?"), append(args, *update.AbsentEndDate)
	}
	if update.CoverWorkerName != nil {
		set, args = append(set, "cover_worker_name = ?"), append(args, *update.CoverWorkerName)
	}
	if update.CoverStartDate != nil {
		set, args = append(set, "cover_start_date = ?"), append(args, *update.CoverStartDate)
	}
	if update.CoverEndDate != nil {
		set, args = append(set, "cover_end_date = ?"), append(args, *update.CoverEndDate)
	}
	if update.Note != nil {
		set, args = append(set, "note = ?"), append(args, *update.Note)
	}
	if len(set) == 0 {
		return nil
	}
	set = append(set, "updated_ts = ?")
	args = append(args, time.Now().Unix(), update.UID)
	_, err := d.db.ExecContext(ctx, `UPDATE salon_rota SET `+strings.Join(set, ", ")+` WHERE uid = ? AND row_status = 'NORMAL'`, args...)
	return err
}

func (d *DB) DeleteSalonRotaEntry(ctx context.Context, uid string) error {
	_, err := d.db.ExecContext(ctx, `UPDATE salon_rota SET row_status = 'ARCHIVED' WHERE uid = ?`, uid)
	return err
}

func scanSalonRotaEntries(rows *sql.Rows) ([]*store.SalonRotaEntry, error) {
	list := []*store.SalonRotaEntry{}
	for rows.Next() {
		item := &store.SalonRotaEntry{}
		if err := rows.Scan(
			&item.ID,
			&item.UID,
			&item.WorkerName,
			&item.LastBookableDate,
			&item.AbsentStartDate,
			&item.AbsentEndDate,
			&item.CoverWorkerName,
			&item.CoverStartDate,
			&item.CoverEndDate,
			&item.Note,
			&item.CreatedTs,
			&item.UpdatedTs,
		); err != nil {
			return nil, err
		}
		list = append(list, item)
	}
	return list, rows.Err()
}
