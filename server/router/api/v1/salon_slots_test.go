package v1

import (
	"testing"
)

func TestSalonAlignedSlotLabels(t *testing.T) {
	labels := salonAlignedSlotLabels(60)
	if len(labels) < 2 {
		t.Fatalf("expected multiple 60-min slots, got %v", labels)
	}
	if labels[0] != "10:00 AM" || labels[1] != "11:00 AM" {
		t.Fatalf("60-min grid = %v, want 10:00 AM then 11:00 AM", labels[:2])
	}
}

func TestSalonPeriodMorningSlots(t *testing.T) {
	day := "2026-05-26"
	labels, err := salonCustomerSlotLabels(day, 30, salonPeriodMorning)
	if err != nil {
		t.Fatalf("salonCustomerSlotLabels: %v", err)
	}
	if len(labels) == 0 {
		t.Fatal("expected morning slots")
	}
	last := labels[len(labels)-1]
	if last == "02:00 PM" || last == "06:00 PM" {
		t.Fatalf("morning must not include afternoon/evening: last=%s", last)
	}
	for _, label := range labels {
		if !salonSlotWithinPeriod(day, label, 30, salonPeriodMorning) {
			t.Fatalf("%s should be in morning period", label)
		}
	}
}

func TestSalonAdminFullDaySlots(t *testing.T) {
	labels, err := salonAdminSlotLabels("2026-05-26", 15, "")
	if err != nil {
		t.Fatalf("salonAdminSlotLabels: %v", err)
	}
	if len(labels) < 40 {
		t.Fatalf("expected many 15-min slots, got %d", len(labels))
	}
}
