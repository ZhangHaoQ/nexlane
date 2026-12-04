package middleware

import (
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/constant"
	"github.com/QuantumNous/new-api/model"
	"github.com/gin-gonic/gin"
	"github.com/glebarez/sqlite"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"
)

func setupVoiceCloneChannelTest(t *testing.T) {
	t.Helper()
	originalDB := model.DB
	originalMemoryCacheEnabled := common.MemoryCacheEnabled

	dsn := fmt.Sprintf("file:%s?mode=memory&cache=shared", strings.ReplaceAll(t.Name(), "/", "_"))
	db, err := gorm.Open(sqlite.Open(dsn), &gorm.Config{})
	require.NoError(t, err)
	require.NoError(t, db.AutoMigrate(&model.Channel{}, &model.Ability{}, &model.VoiceClone{}))
	model.DB = db
	common.MemoryCacheEnabled = true

	priority := int64(0)
	weight := uint(100)
	for _, channel := range []struct {
		id     int
		status int
	}{{id: 3501, status: common.ChannelStatusEnabled}, {id: 3502, status: common.ChannelStatusManuallyDisabled}} {
		require.NoError(t, db.Create(&model.Channel{
			Id:       channel.id,
			Type:     constant.ChannelTypeMiniMax,
			Key:      fmt.Sprintf("key-%d", channel.id),
			Status:   channel.status,
			Name:     fmt.Sprintf("minimax-%d", channel.id),
			Weight:   &weight,
			Models:   "speech-2.8-turbo",
			Group:    "default",
			Priority: &priority,
		}).Error)
		require.NoError(t, db.Create(&model.Ability{
			Group:     "default",
			Model:     "speech-2.8-turbo",
			ChannelId: channel.id,
			Enabled:   channel.status == common.ChannelStatusEnabled,
			Priority:  &priority,
			Weight:    weight,
		}).Error)
	}
	require.NoError(t, db.Create(&model.VoiceClone{UserId: 7, ChannelId: 3501, VoiceId: "voiceowned", Name: "Mine"}).Error)
	require.NoError(t, db.Create(&model.VoiceClone{UserId: 7, ChannelId: 3502, VoiceId: "voiceoffline", Name: "Offline"}).Error)
	model.InitChannelCache()

	t.Cleanup(func() {
		model.DB = originalDB
		common.MemoryCacheEnabled = originalMemoryCacheEnabled
		sqlDB, err := db.DB()
		if err == nil {
			require.NoError(t, sqlDB.Close())
		}
	})
}

func TestSelectVoiceCloneChannelPinsClonedVoicesToTheirOwnerAndChannel(t *testing.T) {
	setupVoiceCloneChannelTest(t)
	gin.SetMode(gin.TestMode)

	tests := []struct {
		name        string
		userId      int
		voice       string
		model       string
		wantChannel int
		wantErr     string
	}{
		{name: "built-in voice selects normally", userId: 7, voice: "male-qn-qingse", model: "speech-2.8-turbo"},
		{name: "owner is pinned to the cloning channel", userId: 7, voice: "voiceowned", model: "speech-2.8-turbo", wantChannel: 3501},
		{name: "another user cannot use the voice", userId: 8, voice: "voiceowned", model: "speech-2.8-turbo", wantErr: "voice not found"},
		{name: "disabled cloning channel is not replaced", userId: 7, voice: "voiceoffline", model: "speech-2.8-turbo", wantErr: "unavailable"},
		{name: "model must be enabled on the cloning channel", userId: 7, voice: "voiceowned", model: "speech-02-hd", wantErr: "not available"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			body := fmt.Sprintf(`{"model":%q,"input":"hello","voice":%q}`, tt.model, tt.voice)
			ctx, _ := gin.CreateTestContext(httptest.NewRecorder())
			ctx.Request = httptest.NewRequest(http.MethodPost, "/v1/audio/speech", strings.NewReader(body))
			ctx.Request.Header.Set("Content-Type", "application/json")
			ctx.Set("id", tt.userId)

			channel, group, err := selectVoiceCloneChannel(ctx, tt.model, "default")

			if tt.wantErr != "" {
				require.Error(t, err)
				assert.Contains(t, err.Error(), tt.wantErr)
				assert.Nil(t, channel)
				return
			}
			require.NoError(t, err)
			replayed, readErr := io.ReadAll(ctx.Request.Body)
			require.NoError(t, readErr)
			assert.JSONEq(t, body, string(replayed))
			_, pinned := common.GetContextKey(ctx, constant.ContextKeyTokenSpecificChannelId)
			if tt.wantChannel == 0 {
				assert.Nil(t, channel)
				assert.False(t, pinned)
				return
			}
			require.NotNil(t, channel)
			assert.Equal(t, tt.wantChannel, channel.Id)
			assert.Equal(t, "default", group)
			assert.True(t, pinned)
		})
	}
}
