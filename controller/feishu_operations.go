package controller

import (
	"context"
	"fmt"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/service"
	"github.com/gin-gonic/gin"
)

type feishuOperationsHandler struct{}

func (feishuOperationsHandler) Type() string            { return "feishu_operations" }
func (feishuOperationsHandler) Enabled() bool           { return service.FeishuOperationsConfigured() }
func (feishuOperationsHandler) Interval() time.Duration { return time.Minute }
func (feishuOperationsHandler) NewPayload() any         { return nil }
func (feishuOperationsHandler) Run(ctx context.Context, task *model.SystemTask, runnerID string) {
	if !service.FeishuOperationsConfigured() {
		finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusFailed, nil, fmt.Errorf("Feishu bot is not configured"))
		return
	}
	now := common.GetTimestamp()
	collectErr := service.CollectFeishuOperations(ctx, now)
	healthBody := "The operations check completed successfully."
	if collectErr != nil {
		healthBody = "The operations check could not finish. Review database connectivity and task status; the absence of other alerts does not prove service health."
	}
	if err := model.QueueFeishuSignal(ctx, "monitor_health", collectErr != nil, 2, "Nexlane operations monitoring incomplete", healthBody, now); err != nil {
		collectErr = err
	}
	// Pending notifications must still drain if a different data source is down.
	sent, sendErr := service.DispatchFeishuNotifications(ctx, now, service.SendQueuedFeishuNotification)
	if sendErr != nil {
		service.NotifyFeishuDeliveryFailure(ctx, now)
	}
	if collectErr != nil || sendErr != nil {
		finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusFailed, map[string]int{"sent": sent}, fmt.Errorf("Feishu operations check or delivery failed; review queue status and service configuration"))
		return
	}
	if err := model.DB.WithContext(ctx).Where("sent_at > 0 AND sent_at < ?", now-30*86400).Delete(&model.FeishuNotification{}).Error; err != nil {
		finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusFailed, nil, err)
		return
	}
	finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusSucceeded, map[string]int{"sent": sent}, nil)
}
func GetFeishuOperationsStatus(c *gin.Context) {
	status, err := model.GetFeishuQueueStatus(c.Request.Context())
	if err != nil {
		common.ApiError(c, err)
		return
	}
	c.JSON(200, gin.H{"success": true, "data": gin.H{"configured": service.FeishuOperationsConfigured(), "queue": status}})
}
func TestFeishuOperations(c *gin.Context) {
	if !service.FeishuOperationsConfigured() {
		c.JSON(200, gin.H{"success": false, "message": "Configure an official Feishu/Lark bot before testing."})
		return
	}
	now := common.GetTimestamp()
	err := model.InsertFeishuNotification(model.DB.WithContext(c.Request.Context()), model.FeishuNotification{EventKey: fmt.Sprintf("test:%d", now/60), Kind: "delivery_test", Severity: 2, Title: "Nexlane Feishu delivery test", Body: "This test contains no customer data. Confirm that the card appears in the intended operations group.", CreatedAt: now})
	if err != nil {
		common.ApiError(c, err)
		return
	}
	_, _, err = service.EnqueueSystemTask("feishu_operations", nil)
	if err != nil {
		common.ApiError(c, err)
		return
	}
	c.JSON(200, gin.H{"success": true, "message": "Test queued. Check queue status and confirm receipt in Feishu."})
}
