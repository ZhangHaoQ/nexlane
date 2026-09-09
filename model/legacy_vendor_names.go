package model

import (
	"gorm.io/gorm"
	"strings"
)

// Legacy system-supplied names are normalized for display without changing IDs
// or rewriting customer metadata. Escaped keys are compatibility input, not copy.
var legacyVendorNames = map[string]string{
	"\u667a\u8c31":             "Zhipu",
	"\u963f\u91cc\u5df4\u5df4": "Alibaba",
	"\u767e\u5ea6":             "Baidu",
	"\u8baf\u98de":             "iFlytek",
	"\u817e\u8baf":             "Tencent",
	"\u96f6\u4e00\u4e07\u7269": "01.AI",
	"\u5b57\u8282\u8df3\u52a8": "ByteDance",
	"\u5feb\u624b":             "Kuaishou",
	"\u5373\u68a6":             "Jimeng",
	"\u5fae\u8f6f":             "Microsoft",
}

func (v *Vendor) AfterFind(_ *gorm.DB) error {
	if name, ok := legacyVendorNames[v.Name]; ok {
		v.Name = name
	}
	return nil
}

func vendorNameAliases(name string, exact bool) []string {
	names := []string{name}
	for legacy, current := range legacyVendorNames {
		matches := strings.EqualFold(current, name)
		if !exact {
			matches = strings.Contains(strings.ToLower(current), strings.ToLower(name))
		}
		if matches {
			names = append(names, legacy)
		}
	}
	return names
}
