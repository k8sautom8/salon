package v1

import (
	"testing"
	"time"
)

func TestIsSalonSlotOpenForBooking(t *testing.T) {
	loc := salonISTLocation()
	// Tuesday 26 May 2026 14:50 IST — next hour slot is 3:00 PM (10 minutes away).
	now := time.Date(2026, 5, 26, 14, 50, 0, 0, loc)

	tests := []struct {
		name     string
		date     string
		slot     string
		expected bool
	}{
		{"past date", "2026-05-25", "03:00 PM", false},
		{"past slot same day", "2026-05-26", "02:00 PM", false},
		{"within 15 minutes notice", "2026-05-26", "03:00 PM", false},
		{"later today", "2026-05-26", "04:00 PM", true},
		{"future day", "2026-05-27", "10:00 AM", true},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got := isSalonSlotOpenForBooking(tc.date, tc.slot, now)
			if got != tc.expected {
				t.Fatalf("isSalonSlotOpenForBooking(%q, %q) = %v, want %v", tc.date, tc.slot, got, tc.expected)
			}
		})
	}
}

func TestParseSalonSlotStart(t *testing.T) {
	start, err := parseSalonSlotStart("2026-05-26", "02:00 PM")
	if err != nil {
		t.Fatalf("parseSalonSlotStart: %v", err)
	}
	loc := salonISTLocation()
	if start.Location().String() != loc.String() {
		t.Fatalf("location = %s, want %s", start.Location(), loc)
	}
	if start.Hour() != 14 || start.Minute() != 0 {
		t.Fatalf("time = %v, want 14:00", start)
	}
}
