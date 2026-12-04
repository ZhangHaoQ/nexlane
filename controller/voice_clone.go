package controller

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"path/filepath"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/constant"
	"github.com/QuantumNous/new-api/logger"
	"github.com/QuantumNous/new-api/model"
	relaycommon "github.com/QuantumNous/new-api/relay/common"
	"github.com/QuantumNous/new-api/relay/helper"
	"github.com/QuantumNous/new-api/relaykit/types"
	"github.com/QuantumNous/new-api/service"
	"github.com/gin-gonic/gin"
)

// MiniMax accepts mp3, m4a and wav samples of 10 seconds to 5 minutes, up to 20 MB.
const maxVoiceSampleBytes = 20 << 20

var voiceSampleExtensions = map[string]bool{".mp3": true, ".m4a": true, ".wav": true}

type voiceCloneObject struct {
	Object    string `json:"object"`
	VoiceId   string `json:"voice_id"`
	Name      string `json:"name"`
	CreatedAt int64  `json:"created_at"`
}

func newVoiceCloneObject(voice model.VoiceClone) voiceCloneObject {
	return voiceCloneObject{Object: "voice", VoiceId: voice.VoiceId, Name: voice.Name, CreatedAt: voice.CreatedAt}
}

func voiceCloneError(c *gin.Context, status int, code types.ErrorCode, message string) {
	c.JSON(status, gin.H{"error": types.NewErrorWithStatusCode(errors.New(message), code, status).ToOpenAIError()})
}

// CreateVoiceClone handles POST /v1/audio/voices (multipart: file, name, consent=true).
func CreateVoiceClone(c *gin.Context) {
	if common.GetContextKeyInt(c, constant.ContextKeyChannelType) != constant.ChannelTypeMiniMax {
		voiceCloneError(c, http.StatusBadRequest, types.ErrorCodeInvalidRequest, "voice cloning requires a MiniMax channel")
		return
	}
	// A cloned voice lives on one MiniMax account, so every later request must reach the same key.
	if common.GetContextKeyBool(c, constant.ContextKeyChannelIsMultiKey) {
		voiceCloneError(c, http.StatusBadRequest, types.ErrorCodeInvalidRequest, "voice cloning requires a single-key MiniMax channel")
		return
	}
	if c.PostForm("consent") != "true" {
		voiceCloneError(c, http.StatusBadRequest, types.ErrorCodeInvalidRequest, "consent=true is required to confirm you have the right to clone this voice")
		return
	}
	name := strings.TrimSpace(c.PostForm("name"))
	if name == "" || utf8.RuneCountInString(name) > 64 {
		voiceCloneError(c, http.StatusBadRequest, types.ErrorCodeInvalidRequest, "name is required and must be at most 64 characters")
		return
	}
	file, header, err := c.Request.FormFile("file")
	if err != nil {
		voiceCloneError(c, http.StatusBadRequest, types.ErrorCodeInvalidRequest, "file is required")
		return
	}
	defer file.Close()
	if header.Size <= 0 || header.Size > maxVoiceSampleBytes {
		voiceCloneError(c, http.StatusBadRequest, types.ErrorCodeInvalidRequest, "file must be at most 20 MB")
		return
	}
	extension := strings.ToLower(filepath.Ext(header.Filename))
	if !voiceSampleExtensions[extension] {
		voiceCloneError(c, http.StatusBadRequest, types.ErrorCodeInvalidRequest, "file must be mp3, m4a or wav")
		return
	}

	info := relaycommon.GenRelayInfoOpenAIAudio(c, nil)
	info.InitChannelMeta(c)
	info.TaskRelayInfo = &relaycommon.TaskRelayInfo{Action: "voice_clone"}
	priceData, err := helper.ModelPriceHelperPerCall(c, info)
	if err != nil {
		voiceCloneError(c, http.StatusBadRequest, types.ErrorCodeModelPriceError, err.Error())
		return
	}
	info.PriceData = priceData
	if !priceData.FreeModel {
		if apiErr := service.PreConsumeBilling(c, priceData.Quota, info); apiErr != nil {
			c.JSON(apiErr.StatusCode, gin.H{"error": apiErr.ToOpenAIError()})
			return
		}
	}
	refund := func() {
		if info.Billing != nil {
			info.Billing.Refund(c)
		}
	}

	client, err := service.GetHttpClientWithProxySettings(info.ChannelSetting.Proxy, info.ChannelSetting)
	if err != nil {
		refund()
		voiceCloneError(c, http.StatusInternalServerError, types.ErrorCodeDoRequestFailed, err.Error())
		return
	}
	upstream := service.MiniMaxVoiceUpstream{Client: client, BaseURL: info.ChannelBaseUrl, Key: info.ApiKey}
	voice := model.VoiceClone{
		UserId:    info.UserId,
		ChannelId: info.ChannelId,
		VoiceId:   "voice" + strings.ToLower(common.GetRandomString(20)),
		Name:      name,
		CreatedAt: time.Now().Unix(),
	}
	ctx, cancel := context.WithTimeout(c.Request.Context(), 2*time.Minute)
	defer cancel()
	if err = service.CloneMiniMaxVoice(ctx, upstream, file, "sample"+extension, voice.VoiceId); err != nil {
		refund()
		logger.LogError(c, fmt.Sprintf("voice clone failed on channel #%d: %s", info.ChannelId, err.Error()))
		voiceCloneError(c, http.StatusBadGateway, types.ErrorCodeBadResponse, err.Error())
		return
	}
	if err = model.CreateVoiceClone(&voice); err != nil {
		refund()
		if deleteErr := service.DeleteMiniMaxVoice(ctx, upstream, voice.VoiceId); deleteErr != nil {
			logger.LogError(c, fmt.Sprintf("failed to remove unrecorded voice %s: %s", voice.VoiceId, deleteErr.Error()))
		}
		voiceCloneError(c, http.StatusInternalServerError, types.ErrorCodeUpdateDataError, "failed to save voice")
		return
	}

	if err = service.SettleBilling(c, info, priceData.Quota); err != nil {
		logger.LogError(c, "voice clone settle failed: "+err.Error())
	}
	service.LogTaskConsumption(c, info)
	c.JSON(http.StatusOK, newVoiceCloneObject(voice))
}

// ListVoiceClones handles GET /v1/audio/voices.
func ListVoiceClones(c *gin.Context) {
	voices, err := model.GetUserVoiceClones(c.GetInt("id"))
	if err != nil {
		voiceCloneError(c, http.StatusInternalServerError, types.ErrorCodeQueryDataError, "failed to list voices")
		return
	}
	data := make([]voiceCloneObject, 0, len(voices))
	for _, voice := range voices {
		data = append(data, newVoiceCloneObject(voice))
	}
	c.JSON(http.StatusOK, gin.H{"object": "list", "data": data})
}

// DeleteVoiceClone handles DELETE /v1/audio/voices/:voice_id.
func DeleteVoiceClone(c *gin.Context) {
	voice, err := model.GetVoiceCloneByVoiceId(c.Param("voice_id"))
	if err != nil {
		voiceCloneError(c, http.StatusInternalServerError, types.ErrorCodeQueryDataError, "failed to load voice")
		return
	}
	if voice == nil || voice.UserId != c.GetInt("id") {
		voiceCloneError(c, http.StatusNotFound, types.ErrorCodeInvalidRequest, "voice not found")
		return
	}

	// Remove the upstream voice when its channel still exists; the local record goes either way.
	channel, err := model.GetChannelById(voice.ChannelId, true)
	if err == nil {
		key, _, keyErr := channel.GetNextEnabledKey()
		client, clientErr := service.GetHttpClientWithProxySettings(channel.GetSetting().Proxy, channel.GetSetting())
		if keyErr == nil && clientErr == nil {
			upstream := service.MiniMaxVoiceUpstream{Client: client, BaseURL: channel.GetBaseURL(), Key: key}
			ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
			defer cancel()
			if deleteErr := service.DeleteMiniMaxVoice(ctx, upstream, voice.VoiceId); deleteErr != nil {
				logger.LogWarn(c, fmt.Sprintf("upstream delete of voice %s failed: %s", voice.VoiceId, deleteErr.Error()))
			}
		}
	}
	if err = model.DeleteVoiceClone(voice.Id); err != nil {
		voiceCloneError(c, http.StatusInternalServerError, types.ErrorCodeUpdateDataError, "failed to delete voice")
		return
	}
	c.JSON(http.StatusOK, gin.H{"object": "voice.deleted", "voice_id": voice.VoiceId, "deleted": true})
}
