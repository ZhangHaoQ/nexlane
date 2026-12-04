package model

import (
	"errors"

	"gorm.io/gorm"
)

// VoiceClone records a voice cloned on an upstream MiniMax account. The voice
// only exists on the channel it was cloned with, and only its owner may use it.
type VoiceClone struct {
	Id        int    `json:"id"`
	UserId    int    `json:"-" gorm:"index"`
	ChannelId int    `json:"-" gorm:"index"`
	VoiceId   string `json:"voice_id" gorm:"size:64;uniqueIndex"`
	Name      string `json:"name" gorm:"size:64"`
	CreatedAt int64  `json:"created_at" gorm:"bigint"`
}

func CreateVoiceClone(voice *VoiceClone) error {
	return DB.Create(voice).Error
}

// GetVoiceCloneByVoiceId returns nil without an error when the voice is not a clone.
func GetVoiceCloneByVoiceId(voiceId string) (*VoiceClone, error) {
	var voice VoiceClone
	err := DB.Where("voice_id = ?", voiceId).First(&voice).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &voice, nil
}

func GetUserVoiceClones(userId int) ([]VoiceClone, error) {
	var voices []VoiceClone
	err := DB.Where("user_id = ?", userId).Order("id desc").Find(&voices).Error
	return voices, err
}

func DeleteVoiceClone(id int) error {
	return DB.Delete(&VoiceClone{}, id).Error
}
