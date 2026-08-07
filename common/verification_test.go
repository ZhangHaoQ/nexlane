package common

import (
	"context"
	"testing"
	"time"

	"github.com/alicebob/miniredis/v2"
	"github.com/go-redis/redis/v8"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestVerificationCodeMemoryBackend(t *testing.T) {
	previousRedisEnabled := RedisEnabled
	previousRedisClient := RDB
	RedisEnabled = false
	RDB = nil
	t.Cleanup(func() {
		RedisEnabled = previousRedisEnabled
		RDB = previousRedisClient
		verificationMutex.Lock()
		verificationMap = make(map[string]verificationValue)
		verificationMutex.Unlock()
	})

	email := "memory@example.com"
	RegisterVerificationCodeWithKey(email, "123456", EmailVerificationPurpose)

	assert.False(t, VerifyCodeWithKey(email, "654321", EmailVerificationPurpose), "wrong code must be rejected")
	assert.False(t, VerifyCodeWithKey(email, "123456", PasswordResetPurpose), "code must be scoped by purpose")
	assert.True(t, VerifyCodeWithKey(email, "123456", EmailVerificationPurpose))

	// Expired entries must be rejected.
	verificationMutex.Lock()
	verificationMap[EmailVerificationPurpose+email] = verificationValue{
		code: "123456",
		time: time.Now().Add(-time.Duration(VerificationValidMinutes)*time.Minute - time.Second),
	}
	verificationMutex.Unlock()
	assert.False(t, VerifyCodeWithKey(email, "123456", EmailVerificationPurpose), "expired code must be rejected")

	DeleteKey(email, EmailVerificationPurpose)
	assert.False(t, VerifyCodeWithKey(email, "123456", EmailVerificationPurpose), "deleted code must be rejected")
}

func TestVerificationCodeRedisBackend(t *testing.T) {
	previousRedisEnabled := RedisEnabled
	previousRedisClient := RDB
	redisServer := miniredis.RunT(t)
	redisClient := redis.NewClient(&redis.Options{Addr: redisServer.Addr()})
	require.NoError(t, redisClient.Ping(context.Background()).Err())
	RedisEnabled = true
	RDB = redisClient
	t.Cleanup(func() {
		_ = redisClient.Close()
		RedisEnabled = previousRedisEnabled
		RDB = previousRedisClient
	})

	email := "redis@example.com"
	RegisterVerificationCodeWithKey(email, "123456", EmailVerificationPurpose)

	// The code must live in the shared store rather than process memory, so a
	// different pod behind the same Service can verify it (multi-instance
	// deployments previously always failed with "验证码错误或已过期").
	stored, err := redisServer.Get(verificationRedisKey(email, EmailVerificationPurpose))
	require.NoError(t, err)
	assert.Equal(t, "123456", stored)
	ttl := redisServer.TTL(verificationRedisKey(email, EmailVerificationPurpose))
	assert.Greater(t, ttl, time.Duration(0))
	assert.LessOrEqual(t, ttl, time.Duration(VerificationValidMinutes)*time.Minute)

	assert.False(t, VerifyCodeWithKey(email, "654321", EmailVerificationPurpose), "wrong code must be rejected")
	assert.False(t, VerifyCodeWithKey(email, "123456", PasswordResetPurpose), "code must be scoped by purpose")
	assert.True(t, VerifyCodeWithKey(email, "123456", EmailVerificationPurpose))

	// Codes must become invalid once the validity window passes.
	redisServer.FastForward(time.Duration(VerificationValidMinutes)*time.Minute + time.Second)
	assert.False(t, VerifyCodeWithKey(email, "123456", EmailVerificationPurpose), "expired code must be rejected")

	RegisterVerificationCodeWithKey(email, "abcdef", EmailVerificationPurpose)
	DeleteKey(email, EmailVerificationPurpose)
	assert.False(t, redisServer.Exists(verificationRedisKey(email, EmailVerificationPurpose)), "deleted code must be removed from Redis")
	assert.False(t, VerifyCodeWithKey(email, "abcdef", EmailVerificationPurpose), "deleted code must be rejected")
}
