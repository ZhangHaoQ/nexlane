package logger

import (
	"sync"
)

const (
	// payloadHubMaxEntries 内存中保留的最近日志条目数（供管理界面查看）
	payloadHubMaxEntries = 100
	// payloadHubMaxBytes 内存保留区的总字节预算，防止大请求体条目占爆内存
	payloadHubMaxBytes = 16 << 20 // 16MB
	// payloadHubSubBuffer 每个 live 订阅者的缓冲；满则丢弃该条（慢订阅者不阻塞写入路径）
	payloadHubSubBuffer = 256
)

// payloadHub 保存最近的请求/响应体日志条目并向 live 订阅者广播。
// 仅存在于内存，重启即清空；持久化始终是日志文件。
type payloadHub struct {
	mu      sync.RWMutex
	entries [][]byte // 按时间顺序，最新在末尾
	bytes   int
	subs    map[chan []byte]struct{}
}

var payloadLogHub = &payloadHub{subs: make(map[chan []byte]struct{})}

// add 追加一条已序列化的 JSON 日志行（调用方不得再修改该切片），
// 超出条数或字节预算时淘汰最旧的条目，并向所有订阅者非阻塞广播。
func (h *payloadHub) add(line []byte) {
	h.mu.Lock()
	h.entries = append(h.entries, line)
	h.bytes += len(line)
	for len(h.entries) > payloadHubMaxEntries || h.bytes > payloadHubMaxBytes {
		h.bytes -= len(h.entries[0])
		h.entries = h.entries[1:]
	}
	subs := make([]chan []byte, 0, len(h.subs))
	for ch := range h.subs {
		subs = append(subs, ch)
	}
	h.mu.Unlock()

	for _, ch := range subs {
		select {
		case ch <- line:
		default:
			// 慢订阅者丢弃该条，避免阻塞写入路径
		}
	}
}

// snapshot 返回当前保留条目的副本，按时间顺序（最新在末尾）。
func (h *payloadHub) snapshot() [][]byte {
	h.mu.RLock()
	defer h.mu.RUnlock()
	out := make([][]byte, len(h.entries))
	copy(out, h.entries)
	return out
}

// subscribe 注册一个 live 订阅者，返回的 channel 在 unsubscribe 时关闭。
func (h *payloadHub) subscribe() chan []byte {
	ch := make(chan []byte, payloadHubSubBuffer)
	h.mu.Lock()
	h.subs[ch] = struct{}{}
	h.mu.Unlock()
	return ch
}

func (h *payloadHub) unsubscribe(ch chan []byte) {
	h.mu.Lock()
	if _, ok := h.subs[ch]; ok {
		delete(h.subs, ch)
		close(ch)
	}
	h.mu.Unlock()
}

// PayloadLogSnapshot 返回内存中保留的最近日志条目（按时间顺序）。
func PayloadLogSnapshot() [][]byte {
	return payloadLogHub.snapshot()
}

// SubscribePayloadLogs 订阅实时日志条目。
func SubscribePayloadLogs() chan []byte {
	return payloadLogHub.subscribe()
}

// UnsubscribePayloadLogs 取消订阅并关闭 channel。
func UnsubscribePayloadLogs(ch chan []byte) {
	payloadLogHub.unsubscribe(ch)
}
