package v1

import (
	"time"
)

const (
	salonBusinessStartHour = 10
	salonBusinessEndHour   = 22 // evening period ends at 22:00 IST
	salonSlotStepMinutes   = 15
	salonDefaultDuration   = 60
)

var validSalonServiceDurations = map[int32]struct{}{
	15: {}, 30: {}, 45: {}, 60: {}, 75: {}, 90: {},
}

// salonAlignedSlotLabels returns start labels on a grid from salon open (e.g. 60 → 10:00, 11:00 only).
func salonAlignedSlotLabels(durationMinutes int32) []string {
	duration := salonAppointmentDurationMinutes(durationMinutes)
	loc := salonISTLocation()
	base := time.Date(2000, 1, 1, salonBusinessStartHour, 0, 0, 0, loc)
	maxMinute := (22-salonBusinessStartHour)*60 + 45
	labels := make([]string, 0, maxMinute/int(duration)+1)
	for minute := 0; minute <= maxMinute; minute += int(duration) {
		labels = append(labels, base.Add(time.Duration(minute)*time.Minute).Format("03:04 PM"))
	}
	return labels
}

func normalizeSalonServiceDuration(minutes int32) int32 {
	if _, ok := validSalonServiceDurations[minutes]; ok {
		return minutes
	}
	return salonDefaultDuration
}

func salonAppointmentDurationMinutes(duration int32) int32 {
	if duration <= 0 {
		return salonDefaultDuration
	}
	return normalizeSalonServiceDuration(duration)
}

// salonAppointmentEnd returns the exclusive end instant for an appointment block.
func salonAppointmentEnd(dateISO, slotLabel string, durationMinutes int32) (time.Time, error) {
	start, err := parseSalonSlotStart(dateISO, slotLabel)
	if err != nil {
		return time.Time{}, err
	}
	return start.Add(time.Duration(salonAppointmentDurationMinutes(durationMinutes)) * time.Minute), nil
}

func salonIntervalsOverlap(startA, endA, startB, endB time.Time) bool {
	return startA.Before(endB) && startB.Before(endA)
}

// salonSlotFitsBusinessHours reports whether [start, start+duration) ends by salonBusinessEndHour.
func salonSlotFitsBusinessHours(dateISO, slotLabel string, durationMinutes int32) bool {
	start, err := parseSalonSlotStart(dateISO, slotLabel)
	if err != nil {
		return false
	}
	loc := salonISTLocation()
	endLimit := time.Date(start.Year(), start.Month(), start.Day(), salonBusinessEndHour, 0, 0, 0, loc)
	end, err := salonAppointmentEnd(dateISO, slotLabel, durationMinutes)
	if err != nil {
		return false
	}
	return !end.After(endLimit)
}

func salonFormatSlotLabel(t time.Time) string {
	return t.Format("03:04 PM")
}

// salonCustomerSlotLabels returns duration-aligned starts within a 4-hour period (overlap rules apply separately).
func salonCustomerSlotLabels(dateISO string, durationMinutes int32, periodID string) ([]string, error) {
	return salonAlignedSlotLabelsInPeriod(dateISO, durationMinutes, periodID)
}

// salonAdminSlotLabels returns every 15-minute start in the period, or the full day when period is empty.
func salonAdminSlotLabels(dateISO string, durationMinutes int32, periodID string) ([]string, error) {
	if periodID == "" {
		return salonAllSlotLabelsFullDay(dateISO, durationMinutes)
	}
	return salonAllSlotLabelsInPeriod(dateISO, periodID)
}
