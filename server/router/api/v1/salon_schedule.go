package v1

import (
	"context"
	"encoding/json"
	"strings"
	"time"

	"github.com/pkg/errors"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"

	"github.com/usememos/memos/store"
)

func encodeSalonClosedWeekdays(weekdays []int32) string {
	if len(weekdays) == 0 {
		return "[]"
	}
	data, err := json.Marshal(weekdays)
	if err != nil {
		return "[]"
	}
	return string(data)
}

func decodeSalonClosedWeekdays(raw string) []int32 {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil
	}
	var weekdays []int32
	if err := json.Unmarshal([]byte(raw), &weekdays); err != nil {
		return nil
	}
	result := make([]int32, 0, len(weekdays))
	for _, day := range weekdays {
		if day >= 0 && day <= 6 {
			result = append(result, day)
		}
	}
	return result
}

func salonWeekdayIST(dateISO string) (time.Weekday, error) {
	loc := salonISTLocation()
	day, err := time.ParseInLocation("2006-01-02", strings.TrimSpace(dateISO), loc)
	if err != nil {
		return 0, err
	}
	return day.Weekday(), nil
}

func isSalonWeekdayClosed(profile *store.SalonProfile, dateISO string) bool {
	if profile == nil || len(profile.ClosedWeekdays) == 0 {
		return false
	}
	weekday, err := salonWeekdayIST(dateISO)
	if err != nil {
		return false
	}
	for _, closed := range profile.ClosedWeekdays {
		if int32(weekday) == closed {
			return true
		}
	}
	return false
}

func (s *APIV1Service) isSalonHolidayOnDate(ctx context.Context, dateISO string) (bool, error) {
	if dateISO == "" {
		return false, nil
	}
	holiday, err := s.Store.GetSalonHoliday(ctx, &store.FindSalonHoliday{HolidayDate: &dateISO})
	if err != nil {
		return false, errors.Wrap(err, "get salon holiday")
	}
	return holiday != nil, nil
}

// isSalonOpenOnDate reports whether the salon accepts bookings on dateISO (weekly closure + bank holidays).
func (s *APIV1Service) isSalonOpenOnDate(ctx context.Context, dateISO string) (bool, error) {
	if dateISO == "" {
		return true, nil
	}
	profile, err := s.Store.GetSalonProfile(ctx)
	if err != nil {
		return false, errors.Wrap(err, "get salon profile")
	}
	if isSalonWeekdayClosed(profile, dateISO) {
		return false, nil
	}
	isHoliday, err := s.isSalonHolidayOnDate(ctx, dateISO)
	if err != nil {
		return false, err
	}
	return !isHoliday, nil
}

func (s *APIV1Service) salonCatalogServiceByDisplayName(ctx context.Context, displayName string) (*store.SalonCatalogService, error) {
	displayName = strings.TrimSpace(displayName)
	if displayName == "" {
		return nil, status.Errorf(codes.InvalidArgument, "service name is required")
	}
	services, err := s.Store.ListSalonCatalogServices(ctx)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to list services: %v", err)
	}
	for _, service := range services {
		if service.Name == displayName {
			return service, nil
		}
	}
	return nil, status.Errorf(codes.NotFound, "service not found")
}

func (s *APIV1Service) salonServiceDurationForBooking(ctx context.Context, serviceDisplayName string, override int32) (int32, error) {
	if override > 0 {
		return normalizeSalonServiceDuration(override), nil
	}
	if serviceDisplayName == "" {
		return salonDefaultDuration, nil
	}
	service, err := s.salonCatalogServiceByDisplayName(ctx, serviceDisplayName)
	if err != nil {
		return 0, err
	}
	return salonAppointmentDurationMinutes(service.DurationMinutes), nil
}

// isSalonWorkerSlotBlocked reports whether a new booking would overlap existing appointments for the worker.
func (s *APIV1Service) isSalonWorkerSlotBlocked(
	ctx context.Context,
	dateISO, slotLabel, workerName string,
	durationMinutes int32,
	excludeAppointmentID int32,
) (bool, error) {
	if dateISO == "" || slotLabel == "" || workerName == "" {
		return false, nil
	}
	newStart, err := parseSalonSlotStart(dateISO, slotLabel)
	if err != nil {
		return true, err
	}
	newEnd, err := salonAppointmentEnd(dateISO, slotLabel, durationMinutes)
	if err != nil {
		return true, err
	}

	find := &store.FindSalonAppointment{
		AppointmentDate: &dateISO,
		WorkerName:      &workerName,
		ActiveOnly:      true,
	}
	appointments, err := s.Store.ListSalonAppointments(ctx, find)
	if err != nil {
		return false, errors.Wrap(err, "list appointments for overlap")
	}
	for _, appointment := range appointments {
		if excludeAppointmentID != 0 && appointment.ID == excludeAppointmentID {
			continue
		}
		existingStart, err := parseSalonSlotStart(dateISO, appointment.Slot)
		if err != nil {
			continue
		}
		existingEnd, err := salonAppointmentEnd(dateISO, appointment.Slot, appointment.DurationMinutes)
		if err != nil {
			continue
		}
		if salonIntervalsOverlap(newStart, newEnd, existingStart, existingEnd) {
			return true, nil
		}
	}
	return false, nil
}
