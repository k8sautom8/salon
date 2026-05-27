package v1

import (
	"strings"
	"time"

	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
)

// Salon day is split into three 4-hour booking periods (IST).
const (
	salonPeriodMorning   = "morning"
	salonPeriodAfternoon = "afternoon"
	salonPeriodEvening   = "evening"
	salonPeriodHours     = 4
)

type salonPeriodWindow struct {
	id         string
	startHour  int
	startMin   int
	endHour    int
	endMin     int
}

var salonPeriodWindows = []salonPeriodWindow{
	{id: salonPeriodMorning, startHour: 10, startMin: 0, endHour: 14, endMin: 0},
	{id: salonPeriodAfternoon, startHour: 14, startMin: 0, endHour: 18, endMin: 0},
	{id: salonPeriodEvening, startHour: 18, startMin: 0, endHour: 22, endMin: 0},
}

func normalizeSalonPeriod(period string) (string, error) {
	id := strings.ToLower(strings.TrimSpace(period))
	switch id {
	case salonPeriodMorning, salonPeriodAfternoon, salonPeriodEvening:
		return id, nil
	default:
		return "", status.Errorf(codes.InvalidArgument, "period must be morning, afternoon, or evening")
	}
}

func salonPeriodByID(id string) (salonPeriodWindow, bool) {
	for _, window := range salonPeriodWindows {
		if window.id == id {
			return window, true
		}
	}
	return salonPeriodWindow{}, false
}

func salonPeriodBounds(dateISO string, periodID string) (time.Time, time.Time, error) {
	window, ok := salonPeriodByID(periodID)
	if !ok {
		return time.Time{}, time.Time{}, status.Errorf(codes.InvalidArgument, "unknown period")
	}
	loc := salonISTLocation()
	day, err := time.ParseInLocation("2006-01-02", strings.TrimSpace(dateISO), loc)
	if err != nil {
		return time.Time{}, time.Time{}, status.Errorf(codes.InvalidArgument, "invalid date")
	}
	start := time.Date(day.Year(), day.Month(), day.Day(), window.startHour, window.startMin, 0, 0, loc)
	end := time.Date(day.Year(), day.Month(), day.Day(), window.endHour, window.endMin, 0, 0, loc)
	return start, end, nil
}

func salonSlotWithinPeriod(dateISO, slotLabel string, durationMinutes int32, periodID string) bool {
	periodStart, periodEnd, err := salonPeriodBounds(dateISO, periodID)
	if err != nil {
		return false
	}
	start, err := parseSalonSlotStart(dateISO, slotLabel)
	if err != nil {
		return false
	}
	end := start.Add(time.Duration(salonAppointmentDurationMinutes(durationMinutes)) * time.Minute)
	return !start.Before(periodStart) && !end.After(periodEnd)
}

// salonSlotLabelsInWindow returns 15-minute start labels from windowStart inclusive to last start that fits duration before windowEnd.
func salonSlotLabelsInWindow(dateISO string, windowStart, windowEnd time.Time, stepMinutes int, durationMinutes int32) []string {
	duration := int(salonAppointmentDurationMinutes(durationMinutes))
	labels := make([]string, 0)
	for start := windowStart; !start.Add(time.Duration(duration)*time.Minute).After(windowEnd); start = start.Add(time.Duration(stepMinutes) * time.Minute) {
		labels = append(labels, salonFormatSlotLabel(start))
	}
	return labels
}

func salonAlignedSlotLabelsInPeriod(dateISO string, durationMinutes int32, periodID string) ([]string, error) {
	periodStart, periodEnd, err := salonPeriodBounds(dateISO, periodID)
	if err != nil {
		return nil, err
	}
	duration := int(salonAppointmentDurationMinutes(durationMinutes))
	labels := make([]string, 0)
	for start := periodStart; !start.Add(time.Duration(duration) * time.Minute).After(periodEnd); start = start.Add(time.Duration(duration) * time.Minute) {
		labels = append(labels, salonFormatSlotLabel(start))
	}
	return labels, nil
}

func salonAllSlotLabelsInPeriod(dateISO string, periodID string) ([]string, error) {
	periodStart, periodEnd, err := salonPeriodBounds(dateISO, periodID)
	if err != nil {
		return nil, err
	}
	return salonSlotLabelsInWindow(dateISO, periodStart, periodEnd, salonSlotStepMinutes, salonSlotStepMinutes), nil
}

func salonAllSlotLabelsFullDay(dateISO string, durationMinutes int32) ([]string, error) {
	loc := salonISTLocation()
	day, err := time.ParseInLocation("2006-01-02", strings.TrimSpace(dateISO), loc)
	if err != nil {
		return nil, err
	}
	start := time.Date(day.Year(), day.Month(), day.Day(), salonPeriodWindows[0].startHour, 0, 0, 0, loc)
	end := time.Date(day.Year(), day.Month(), day.Day(), salonPeriodWindows[len(salonPeriodWindows)-1].endHour, 0, 0, 0, loc)
	return salonSlotLabelsInWindow(dateISO, start, end, salonSlotStepMinutes, durationMinutes), nil
}
