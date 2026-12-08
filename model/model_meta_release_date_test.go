package model

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestNormalizeReleaseDate(t *testing.T) {
	cases := []struct {
		input string
		want  string
		ok    bool
	}{
		{input: "", want: "", ok: true},
		{input: "  2026-11-20 ", want: "2026-11-20", ok: true},
		{input: "2026-02-30", want: "2026-02-30", ok: false},
		{input: "2026/11/20", want: "2026/11/20", ok: false},
		{input: "20261120", want: "20261120", ok: false},
	}
	for _, tc := range cases {
		got, ok := NormalizeReleaseDate(tc.input)
		assert.Equal(t, tc.want, got, tc.input)
		assert.Equal(t, tc.ok, ok, tc.input)
	}
}

func TestSortModelNamesNewestFirst(t *testing.T) {
	names := []string{"undated-b", "older", "newest-b", "undated-a", "newest-a", "middle"}
	releaseDates := map[string]string{
		"older":    "2025-03-01",
		"newest-a": "2026-11-20",
		"newest-b": "2026-11-20",
		"middle":   "2026-01-15",
	}

	SortModelNamesNewestFirst(names, releaseDates)

	assert.Equal(t, []string{"newest-a", "newest-b", "middle", "older", "undated-a", "undated-b"}, names)
}
