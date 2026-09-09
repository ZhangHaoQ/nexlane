package setting

import (
	"sync"

	"github.com/QuantumNous/new-api/common"
)

var userUsableGroups = map[string]string{
	"default": "Default group",
	"vip":     "VIP group",
}
var userUsableGroupsMutex sync.RWMutex

func GetUserUsableGroupsCopy() map[string]string {
	userUsableGroupsMutex.RLock()
	defer userUsableGroupsMutex.RUnlock()

	copyUserUsableGroups := make(map[string]string)
	for k, v := range userUsableGroups {
		copyUserUsableGroups[k] = normalizeLegacyGroupDescription(v)
	}
	return copyUserUsableGroups
}

func UserUsableGroups2JSONString() string {
	userUsableGroupsMutex.RLock()
	defer userUsableGroupsMutex.RUnlock()

	jsonBytes, err := common.Marshal(userUsableGroups)
	if err != nil {
		common.SysLog("error marshalling user groups: " + err.Error())
	}
	return string(jsonBytes)
}

func UpdateUserUsableGroupsByJSONString(jsonStr string) error {
	userUsableGroupsMutex.Lock()
	defer userUsableGroupsMutex.Unlock()

	userUsableGroups = make(map[string]string)
	if err := common.Unmarshal([]byte(jsonStr), &userUsableGroups); err != nil {
		return err
	}
	for key, description := range userUsableGroups {
		userUsableGroups[key] = normalizeLegacyGroupDescription(description)
	}
	return nil
}

func GetUsableGroupDescription(groupName string) string {
	userUsableGroupsMutex.RLock()
	defer userUsableGroupsMutex.RUnlock()

	if desc, ok := userUsableGroups[groupName]; ok {
		return normalizeLegacyGroupDescription(desc)
	}
	return groupName
}

// Only known system defaults are migrated; custom descriptions stay intact.
func normalizeLegacyGroupDescription(value string) string {
	switch value {
	case "\u9ed8\u8ba4\u5206\u7ec4":
		return "Default group"
	case "vip\u5206\u7ec4":
		return "VIP group"
	default:
		return value
	}
}
