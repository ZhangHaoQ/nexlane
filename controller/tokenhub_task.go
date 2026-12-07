package controller

import (
	"bytes"
	"net/http"
	"strconv"

	"github.com/QuantumNous/new-api/constant"
	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/relay/channel/task/tokenhub"
	"github.com/gin-gonic/gin"
)

func tokenHubNotFound(c *gin.Context, message string) {
	c.JSON(http.StatusNotFound, gin.H{"error": gin.H{"code": "not_found", "message": message}})
}

// TokenHubTaskFetch serves GET /v1/wand/<family>/tasks/<id>: it queries the
// task live upstream and returns TokenHub's body as is, with the upstream
// task ID swapped for the public one. Billing is left to the task poller.
func TokenHubTaskFetch(c *gin.Context) {
	prefix, publicID, ok := tokenhub.ParseQueryPath(c.Request.URL.Path)
	if !ok {
		tokenHubNotFound(c, "unsupported TokenHub task query path")
		return
	}
	task, exist, err := model.GetByTaskId(c.GetInt("id"), publicID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": gin.H{"code": "get_task_failed", "message": err.Error()}})
		return
	}
	if !exist || task == nil ||
		task.Platform != constant.TaskPlatform(strconv.Itoa(constant.ChannelTypeTencent)) ||
		!tokenhub.QueryPrefixMatches(task.Action, prefix) {
		tokenHubNotFound(c, "task not found")
		return
	}
	channel, err := model.GetChannelById(task.ChannelId, true)
	if err != nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": gin.H{"code": "channel_unavailable", "message": "the channel that ran this task is no longer available"}})
		return
	}
	upstreamID := task.GetUpstreamTaskID()
	status, body, err := tokenhub.QueryTask(channel.GetBaseURL(), channel.Key, channel.GetSetting().Proxy, task.Action, upstreamID)
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": gin.H{"code": "fetch_task_failed", "message": err.Error()}})
		return
	}
	c.Data(status, "application/json", bytes.ReplaceAll(body, []byte(upstreamID), []byte(task.TaskID)))
}
