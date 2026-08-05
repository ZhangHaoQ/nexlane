package logger

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/QuantumNous/new-api/common"

	"github.com/stretchr/testify/require"
)

// 本文件的测试共享进程内唯一的 payload worker（StartPayloadLogger 幂等），
// 通过 t.TempDir() 隔离日志目录，不使用 t.Parallel()。

func enabledTestConfig(dir string) common.PayloadLogConfig {
	return common.PayloadLogConfig{
		Enabled:       true,
		Dir:           dir,
		MaxBodyKB:     256,
		MaxFileSizeMB: 100,
		MaxBackups:    10,
		MaxAgeDays:    7,
		QueueSize:     16,
	}
}

// waitFileContains 等待日志文件出现 substr（异步消费的同步点，非时序断言）。
func waitFileContains(t *testing.T, path string, substr string) {
	t.Helper()
	require.Eventually(t, func() bool {
		data, err := os.ReadFile(path)
		return err == nil && bytes.Contains(data, []byte(substr))
	}, 3*time.Second, 5*time.Millisecond)
}

func TestPayloadLogger_EnqueueWithNilSinkIsNoOp(t *testing.T) {
	// 未启用/未启动时 sink 为 nil，投递应直接返回而不 panic
	currentPayloadSink.Store(nil)
	EnqueuePayloadLine([]byte("{}\n"))
}

func TestPayloadLogger_WriteAndReload(t *testing.T) {
	dir1 := t.TempDir()
	dir2 := t.TempDir()
	file1 := filepath.Join(dir1, payloadLogFileName)
	file2 := filepath.Join(dir2, payloadLogFileName)

	common.SetPayloadLogConfig(enabledTestConfig(dir1))
	StartPayloadLogger()
	NotifyPayloadConfigChanged()

	// sink 装配是异步的：反复投递探测行直到落盘，确认 worker 已接管 dir1
	require.Eventually(t, func() bool {
		EnqueuePayloadLine([]byte(`{"probe":"dir1"}` + "\n"))
		data, err := os.ReadFile(file1)
		return err == nil && bytes.Contains(data, []byte("dir1"))
	}, 3*time.Second, 5*time.Millisecond)

	// 配置未变化的 reload 不应重建 writer：后续条目继续写入同一文件
	NotifyPayloadConfigChanged()
	EnqueuePayloadLine([]byte(`{"line":"after-noop-reload"}` + "\n"))
	waitFileContains(t, file1, "after-noop-reload")

	// 目录变更：旧队列排干并关闭旧 writer，新条目写入新目录
	common.SetPayloadLogConfig(enabledTestConfig(dir2))
	NotifyPayloadConfigChanged()
	require.Eventually(t, func() bool {
		EnqueuePayloadLine([]byte(`{"probe":"dir2"}` + "\n"))
		data, err := os.ReadFile(file2)
		return err == nil && bytes.Contains(data, []byte("dir2"))
	}, 3*time.Second, 5*time.Millisecond)

	// 禁用：sink 置空，投递不再生效
	disabled := enabledTestConfig(dir2)
	disabled.Enabled = false
	common.SetPayloadLogConfig(disabled)
	NotifyPayloadConfigChanged()
	require.Eventually(t, func() bool {
		return currentPayloadSink.Load() == nil
	}, 3*time.Second, 5*time.Millisecond)
}

func TestPayloadLogger_Rotation(t *testing.T) {
	dir := t.TempDir()
	cfg := enabledTestConfig(dir)
	cfg.MaxFileSizeMB = 1
	cfg.MaxBackups = 1
	common.SetPayloadLogConfig(cfg)
	StartPayloadLogger()
	NotifyPayloadConfigChanged()

	// 写入超过 1MB，触发 lumberjack 切割并仅保留 1 个旧文件
	line := bytes.Repeat([]byte("x"), 1024) // 1KB/行
	require.Eventually(t, func() bool {
		for i := 0; i < 64; i++ {
			EnqueuePayloadLine(append(line, '\n'))
		}
		entries, err := os.ReadDir(dir)
		if err != nil {
			return false
		}
		total := int64(0)
		for _, e := range entries {
			if info, err := e.Info(); err == nil {
				total += info.Size()
			}
		}
		return total > 1<<20
	}, 10*time.Second, 5*time.Millisecond)

	// 等 worker 把队列剩余条目写完并完成切割，此后目录内最多保留
	// 当前文件 + MaxBackups 个旧文件（滚动删除生效）
	require.Eventually(t, func() bool {
		entries, err := os.ReadDir(dir)
		if err != nil {
			return false
		}
		return len(entries) == 2
	}, 3*time.Second, 5*time.Millisecond)
}
