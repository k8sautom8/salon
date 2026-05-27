package store

import (
	"encoding/json"
	"strings"
)

// EncodeSalonClosedWeekdaysJSON serializes weekly closed days for storage.
func EncodeSalonClosedWeekdaysJSON(weekdays []int32) string {
	if len(weekdays) == 0 {
		return "[]"
	}
	data, err := json.Marshal(weekdays)
	if err != nil {
		return "[]"
	}
	return string(data)
}

// DecodeSalonClosedWeekdaysJSON parses weekly closed days from storage.
func DecodeSalonClosedWeekdaysJSON(raw string) []int32 {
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
