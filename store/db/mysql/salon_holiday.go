package mysql

import (
	"context"
	"database/sql"
	"errors"
	"strings"
	"time"

	"github.com/usememos/memos/store"
)

func (d *DB) ListSalonHolidays(ctx context.Context) ([]*store.SalonHoliday, error) {
	rows, err := d.db.QueryContext(ctx, `
		SELECT id, uid, holiday_date, label, created_ts, updated_ts
		FROM salon_holiday
		WHERE row_status = 'NORMAL'
		ORDER BY holiday_date ASC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanSalonHolidays(rows)
}

func (d *DB) GetSalonHoliday(ctx context.Context, find *store.FindSalonHoliday) (*store.SalonHoliday, error) {
	if find.UID == nil && find.HolidayDate == nil {
		return nil, errors.New("uid or holiday_date is required")
	}
	where, args := []string{"row_status = 'NORMAL'"}, []any{}
	if find.UID != nil {
		where, args = append(where, "uid = ?"), append(args, *find.UID)
	}
	if find.HolidayDate != nil {
		where, args = append(where, "holiday_date = ?"), append(args, *find.HolidayDate)
	}
	row := d.db.QueryRowContext(ctx, `
		SELECT id, uid, holiday_date, label, created_ts, updated_ts
		FROM salon_holiday
		WHERE `+strings.Join(where, " AND "),
		args...,
	)
	item := &store.SalonHoliday{}
	if err := row.Scan(&item.ID, &item.UID, &item.HolidayDate, &item.Label, &item.CreatedTs, &item.UpdatedTs); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, nil
		}
		return nil, err
	}
	return item, nil
}

func (d *DB) CreateSalonHoliday(ctx context.Context, create *store.SalonHoliday) (*store.SalonHoliday, error) {
	now := time.Now().Unix()
	result, err := d.db.ExecContext(ctx, `
		INSERT INTO salon_holiday (uid, holiday_date, label, created_ts, updated_ts)
		VALUES (?, ?, ?, ?, ?)`,
		create.UID, create.HolidayDate, create.Label, now, now,
	)
	if err != nil {
		return nil, err
	}
	rawID, err := result.LastInsertId()
	if err != nil {
		return nil, err
	}
	create.ID = int32(rawID)
	create.CreatedTs = now
	create.UpdatedTs = now
	return create, nil
}

func (d *DB) DeleteSalonHoliday(ctx context.Context, uid string) error {
	_, err := d.db.ExecContext(ctx, `UPDATE salon_holiday SET row_status = 'ARCHIVED' WHERE uid = ?`, uid)
	return err
}

func scanSalonHolidays(rows *sql.Rows) ([]*store.SalonHoliday, error) {
	list := []*store.SalonHoliday{}
	for rows.Next() {
		item := &store.SalonHoliday{}
		if err := rows.Scan(&item.ID, &item.UID, &item.HolidayDate, &item.Label, &item.CreatedTs, &item.UpdatedTs); err != nil {
			return nil, err
		}
		list = append(list, item)
	}
	return list, rows.Err()
}
