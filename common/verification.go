package common

import (
	"errors"
	"strings"
	"sync"
	"time"

	"github.com/go-redis/redis/v8"
	"github.com/google/uuid"
)

type verificationValue struct {
	code string
	time time.Time
}

const (
	EmailVerificationPurpose = "v"
	PasswordResetPurpose     = "r"
)

var verificationMutex sync.Mutex
var verificationMap map[string]verificationValue
var verificationMapMaxSize = 10
var VerificationValidMinutes = 10

func GenerateVerificationCode(length int) string {
	code := uuid.New().String()
	code = strings.Replace(code, "-", "", -1)
	if length == 0 {
		return code
	}
	return code[:length]
}

// verificationRedisKey prefixes codes so they are namespaced in the shared
// Redis instance and recognizable in scans.
func verificationRedisKey(key string, purpose string) string {
	return "verification:" + purpose + key
}

// verificationRedisAvailable reports whether codes should be stored in Redis.
// Storing codes in Redis is required for multi-instance deployments: with
// per-process memory storage, a code sent by one pod cannot be verified by
// another pod behind the same Service.
func verificationRedisAvailable() bool {
	return RedisEnabled && RDB != nil
}

func RegisterVerificationCodeWithKey(key string, code string, purpose string) {
	if verificationRedisAvailable() {
		err := RedisSet(verificationRedisKey(key, purpose), code, time.Duration(VerificationValidMinutes)*time.Minute)
		if err == nil {
			return
		}
		SysError("failed to save verification code to Redis, falling back to memory: " + err.Error())
	}
	verificationMutex.Lock()
	defer verificationMutex.Unlock()
	verificationMap[purpose+key] = verificationValue{
		code: code,
		time: time.Now(),
	}
	if len(verificationMap) > verificationMapMaxSize {
		removeExpiredPairs()
	}
}

func VerifyCodeWithKey(key string, code string, purpose string) bool {
	if verificationRedisAvailable() {
		value, err := RedisGet(verificationRedisKey(key, purpose))
		if err == nil {
			return code == value
		}
		if errors.Is(err, redis.Nil) {
			return false
		}
		SysError("failed to read verification code from Redis, falling back to memory: " + err.Error())
	}
	verificationMutex.Lock()
	defer verificationMutex.Unlock()
	value, okay := verificationMap[purpose+key]
	now := time.Now()
	if !okay || int(now.Sub(value.time).Seconds()) >= VerificationValidMinutes*60 {
		return false
	}
	return code == value.code
}

func DeleteKey(key string, purpose string) {
	if verificationRedisAvailable() {
		if err := RedisDel(verificationRedisKey(key, purpose)); err != nil {
			SysError("failed to delete verification code from Redis: " + err.Error())
		}
	}
	// Always clear the memory copy as well, in case a Redis failure above or
	// during registration left a fallback entry behind.
	verificationMutex.Lock()
	defer verificationMutex.Unlock()
	delete(verificationMap, purpose+key)
}

// no lock inside, so the caller must lock the verificationMap before calling!
func removeExpiredPairs() {
	now := time.Now()
	for key := range verificationMap {
		if int(now.Sub(verificationMap[key].time).Seconds()) >= VerificationValidMinutes*60 {
			delete(verificationMap, key)
		}
	}
}

func init() {
	verificationMutex.Lock()
	defer verificationMutex.Unlock()
	verificationMap = make(map[string]verificationValue)
}
