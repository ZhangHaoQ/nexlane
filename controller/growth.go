package controller

import (
	"context"
	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/relaykit/dto"
	"github.com/QuantumNous/new-api/service"
	"github.com/gin-gonic/gin"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"time"
)

func RecordGrowthEvent(c *gin.Context) {
	// This endpoint receives no cookies or auth headers. A same-origin JSON POST
	// prevents other websites from using visitors to write analytics records.
	origin, err := url.Parse(c.GetHeader("Origin"))
	if err != nil || origin.Host != c.Request.Host || (origin.Scheme != "https" && origin.Scheme != "http") || origin.User != nil || origin.RawQuery != "" || origin.Path != "" || origin.Fragment != "" {
		c.Status(http.StatusForbidden)
		return
	}
	if c.ContentType() != "application/json" {
		c.Status(http.StatusUnsupportedMediaType)
		return
	}
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 1024)
	body, err := io.ReadAll(c.Request.Body)
	if err != nil {
		c.Status(http.StatusRequestEntityTooLarge)
		return
	}
	var event model.GrowthEvent
	if common.Unmarshal(body, &event) != nil || model.ValidateGrowthEvent(event) != nil {
		c.Status(http.StatusBadRequest)
		return
	}
	ctx, cancel := context.WithTimeout(c.Request.Context(), 2*time.Second)
	defer cancel()
	if err := model.InsertGrowthEvent(ctx, event, common.GetTimestamp()); err != nil {
		c.Status(http.StatusServiceUnavailable)
		return
	}
	c.Status(http.StatusNoContent)
}
func GetGrowthReport(c *gin.Context) {
	days, err := strconv.Atoi(c.DefaultQuery("days", "30"))
	if err != nil || days < 1 || days > 90 {
		c.JSON(400, gin.H{"success": false, "message": "days must be between 1 and 90"})
		return
	}
	now := common.GetTimestamp()
	ctx, cancel := context.WithTimeout(c.Request.Context(), 10*time.Second)
	defer cancel()
	report, err := model.GetGrowthReport(ctx, now-int64(days)*86400, now)
	if err != nil {
		common.ApiError(c, err)
		return
	}
	c.JSON(200, gin.H{"success": true, "data": report})
}
func TestOperationalAlert(c *gin.Context) {
	err := service.DeliverRootNotification(dto.NotifyTypeOperationalTest, "[Nexlane] Alert delivery test", "This is a test of the Nexlane operational alert delivery channel. No customer data is included.")
	if err != nil {
		c.JSON(200, gin.H{"success": false, "message": "Alert delivery failed. Check the notification destination and SMTP configuration."})
		return
	}
	c.JSON(200, gin.H{"success": true, "message": "Notification accepted by the configured delivery service. Check the destination inbox."})
}
