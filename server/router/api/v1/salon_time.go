package v1

import (
	"strings"
	"time"
)

const salonMinBookingNotice = 15 * time.Minute

// salonISTLocation returns the salon booking timezone (India Standard Time).
func salonISTLocation() *time.Location {
	loc, err := time.LoadLocation("Asia/Kolkata")
	if err != nil {
		return time.FixedZone("IST", 5*3600+30*60)
	}
	return loc
}

// parseSalonSlotStart returns the slot start instant on dateISO in IST.
func parseSalonSlotStart(dateISO, slotLabel string) (time.Time, error) {
	loc := salonISTLocation()
	day, err := time.ParseInLocation("2006-01-02", strings.TrimSpace(dateISO), loc)
	if err != nil {
		return time.Time{}, err
	}
	parsed, err := time.ParseInLocation("03:04 PM", strings.TrimSpace(slotLabel), loc)
	if err != nil {
		return time.Time{}, err
	}
	return time.Date(day.Year(), day.Month(), day.Day(), parsed.Hour(), parsed.Minute(), 0, 0, loc), nil
}

// isSalonDateBookable reports whether appointments may be scheduled on dateISO (IST calendar day).
func isSalonDateBookable(dateISO string, now time.Time) bool {
	loc := salonISTLocation()
	day, err := time.ParseInLocation("2006-01-02", strings.TrimSpace(dateISO), loc)
	if err != nil {
		return false
	}
	nowIST := now.In(loc)
	today := time.Date(nowIST.Year(), nowIST.Month(), nowIST.Day(), 0, 0, 0, 0, loc)
	return !day.Before(today)
}

// isSalonSlotOpenForBooking reports whether a slot on dateISO can still be booked (IST, 15-minute notice).
func isSalonSlotOpenForBooking(dateISO, slotLabel string, now time.Time) bool {
	if !isSalonDateBookable(dateISO, now) {
		return false
	}
	start, err := parseSalonSlotStart(dateISO, slotLabel)
	if err != nil {
		return false
	}
	loc := salonISTLocation()
	nowIST := now.In(loc)
	day, err := time.ParseInLocation("2006-01-02", strings.TrimSpace(dateISO), loc)
	if err != nil {
		return false
	}
	today := time.Date(nowIST.Year(), nowIST.Month(), nowIST.Day(), 0, 0, 0, 0, loc)
	if day.After(today) {
		return true
	}
	return !start.Before(nowIST.Add(salonMinBookingNotice))
}
