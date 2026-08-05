package logger

import (
	"bytes"
	"fmt"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func newTestPayloadHub() *payloadHub {
	return &payloadHub{subs: make(map[chan []byte]struct{})}
}

func TestPayloadHubEvictsByCount(t *testing.T) {
	h := newTestPayloadHub()
	for i := 0; i < payloadHubMaxEntries+50; i++ {
		h.add([]byte(fmt.Sprintf(`{"i":%d}`, i)))
	}
	snap := h.snapshot()
	require.Len(t, snap, payloadHubMaxEntries)
	// 保留最新的 100 条：最旧为第 50 条，最新为第 149 条
	assert.Contains(t, string(snap[0]), `"i":50`)
	assert.Contains(t, string(snap[len(snap)-1]), `"i":149`)
}

func TestPayloadHubEvictsByBytes(t *testing.T) {
	h := newTestPayloadHub()
	line := bytes.Repeat([]byte("x"), 1<<20) // 1MB/条
	for i := 0; i < 20; i++ {
		h.add(line)
	}
	snap := h.snapshot()
	require.Len(t, snap, payloadHubMaxBytes/(1<<20))
	assert.LessOrEqual(t, h.bytes, payloadHubMaxBytes)
}

func TestPayloadHubPubSub(t *testing.T) {
	h := newTestPayloadHub()
	ch := h.subscribe()

	h.add([]byte(`{"a":1}`))
	select {
	case line := <-ch:
		assert.Equal(t, `{"a":1}`, string(line))
	default:
		t.Fatal("订阅者应收到广播的条目")
	}

	h.unsubscribe(ch)
	_, ok := <-ch
	assert.False(t, ok, "取消订阅后 channel 应被关闭")

	// 无订阅者时 add 不应 panic
	h.add([]byte(`{"a":2}`))
}

func TestPayloadHubSlowSubscriberDropsWithoutBlocking(t *testing.T) {
	h := newTestPayloadHub()
	ch := h.subscribe()
	defer h.unsubscribe(ch)

	// 订阅者一直不消费，add 不应阻塞；缓冲满后新条目被丢弃
	for i := 0; i < payloadHubSubBuffer+10; i++ {
		h.add([]byte(`{"i":1}`))
	}
	assert.Len(t, ch, payloadHubSubBuffer)
}

func TestPayloadHubSnapshotIsCopy(t *testing.T) {
	h := newTestPayloadHub()
	h.add([]byte(`{"a":1}`))
	snap := h.snapshot()
	snap[0] = []byte("corrupted")
	assert.Equal(t, `{"a":1}`, string(h.snapshot()[0]))
}
