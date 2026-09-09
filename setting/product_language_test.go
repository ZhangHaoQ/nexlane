package setting

import (
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"testing"
)

func TestLegacyGroupAndChatDefaultsKeepIdentifiersAndURLs(t *testing.T) {
	oldGroups, oldChats := UserUsableGroups2JSONString(), Chats2JsonString()
	t.Cleanup(func() { _ = UpdateUserUsableGroupsByJSONString(oldGroups); _ = UpdateChatsByJsonString(oldChats) })
	require.NoError(t, UpdateUserUsableGroupsByJSONString(`{"default":"默认分组","vip":"vip分组","custom":"客户自定义组"}`))
	assert.Equal(t, "Default group", GetUserUsableGroupsCopy()["default"])
	assert.Equal(t, "VIP group", GetUsableGroupDescription("vip"))
	assert.Equal(t, "客户自定义组", GetUsableGroupDescription("custom"))
	require.NoError(t, UpdateChatsByJsonString(`[{"流畅阅读":"fluentread"},{"AMA 问天":"ama://example"}]`))
	assert.Equal(t, "fluentread", Chats[0]["FlowRead"])
	assert.Equal(t, "ama://example", Chats[1]["AMA Chat"])
}
