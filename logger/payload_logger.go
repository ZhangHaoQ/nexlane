package logger

import (
	"fmt"
	"os"
	"path/filepath"
	"sync/atomic"

	"github.com/QuantumNous/new-api/common"

	"gopkg.in/natefinch/lumberjack.v2"
)

const payloadLogFileName = "relay-payload.log"

// payloadSink 是生产者可见的投递目标。lumberjack 实例的生命周期完全由
// 消费 goroutine 持有，生产者只向 channel 投递，天然避免并发写文件问题。
type payloadSink struct {
	queue chan []byte
}

var (
	currentPayloadSink atomic.Pointer[payloadSink]
	payloadReloadCh    = make(chan struct{}, 1)
	payloadDropped     atomic.Int64
	payloadStarted     atomic.Bool
)

// EnqueuePayloadLine 非阻塞投递一条已序列化的 JSON 日志行；队列满即丢弃并计数。
// sink 为 nil（未启用或未启动）时直接返回。
func EnqueuePayloadLine(line []byte) {
	sink := currentPayloadSink.Load()
	if sink == nil {
		return
	}
	select {
	case sink.queue <- line:
	default:
		if n := payloadDropped.Add(1); n%1024 == 1 {
			LogWarn(nil, fmt.Sprintf("payload log queue full, %d entries dropped so far", n))
		}
	}
}

// NotifyPayloadConfigChanged 通知消费 goroutine 异步应用最新配置。
// 非阻塞：可在持有 common.OptionMapRWMutex 写锁的上下文中安全调用。
func NotifyPayloadConfigChanged() {
	select {
	case payloadReloadCh <- struct{}{}:
	default:
	}
}

// StartPayloadLogger 启动请求/响应体日志的消费 goroutine，幂等。
// 应在 main 中 model.InitOptionMap() 之后调用，使首次 apply 即读到 DB 中的最终配置。
func StartPayloadLogger() {
	if !payloadStarted.CompareAndSwap(false, true) {
		return
	}
	w := &payloadLogWorker{}
	w.apply()
	go w.run()
}

type payloadLogWorker struct {
	queue   chan []byte
	writer  *lumberjack.Logger
	cfg     common.PayloadLogConfig
	applied bool
}

// apply 读取当前配置并与已生效配置比较，有变化才重建队列和 writer。
// SyncOptions 会周期性重放所有 option，配置未变时必须跳过，避免 fd 抖动和条目丢失。
func (w *payloadLogWorker) apply() {
	cfg := common.GetPayloadLogConfig()
	if w.applied && cfg == w.cfg {
		return
	}
	// 先把旧队列里已捕获的条目写完，再关闭旧 writer，
	// 避免两个 lumberjack 同时持有同一文件。
	// 注意存在有界丢失窗口：已加载旧 sink 但尚未投递的生产者，其条目会在
	// 排空检查之后落入旧 channel 而丢失。仅在配置变更时发生，可接受。
	if w.queue != nil {
	drain:
		for {
			select {
			case line := <-w.queue:
				if w.writer != nil {
					_, _ = w.writer.Write(line)
					payloadLogHub.add(line)
				}
			default:
				break drain
			}
		}
	}
	if w.writer != nil {
		_ = w.writer.Close()
		w.writer = nil
	}
	w.cfg = cfg
	w.applied = true
	if !cfg.Enabled {
		w.queue = nil
		currentPayloadSink.Store(nil)
		return
	}
	dir := cfg.Dir
	if dir == "" {
		dir = *common.LogDir
	}
	if err := os.MkdirAll(dir, 0o777); err != nil {
		LogError(nil, "payload log: mkdir "+dir+" failed: "+err.Error())
		w.queue = nil
		currentPayloadSink.Store(nil)
		return
	}
	w.queue = make(chan []byte, cfg.QueueSize)
	w.writer = &lumberjack.Logger{
		Filename:   filepath.Join(dir, payloadLogFileName),
		MaxSize:    cfg.MaxFileSizeMB,
		MaxBackups: cfg.MaxBackups,
		MaxAge:     cfg.MaxAgeDays,
		Compress:   cfg.Compress,
	}
	currentPayloadSink.Store(&payloadSink{queue: w.queue})
}

func (w *payloadLogWorker) run() {
	for {
		if w.queue == nil {
			// 未启用时只等配置变更信号，不占 CPU
			<-payloadReloadCh
			w.apply()
			continue
		}
		select {
		case line := <-w.queue:
			_, _ = w.writer.Write(line)
			payloadLogHub.add(line)
		case <-payloadReloadCh:
			w.apply()
		}
	}
}
