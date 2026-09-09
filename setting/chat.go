package setting

import (
	"github.com/QuantumNous/new-api/common"
)

var Chats = []map[string]string{
	//{
	//	"ChatGPT Next Web 官方示例": "https://app.nextchat.dev/#/?settings={\"key\":\"{key}\",\"url\":\"{address}\"}",
	//},
	{
		"Cherry Studio": "cherrystudio://providers/api-keys?v=1&data={cherryConfig}",
	},
	{
		"AionUI": "aionui://provider/add?v=1&data={aionuiConfig}",
	},
	{
		"FlowRead": "fluentread",
	},
	{
		"CC Switch": "ccswitch",
	},
	{
		"DeepChat": "deepchat://provider/install?v=1&data={deepchatConfig}",
	},
	{
		"Lobe Chat official demo": "https://chat-preview.lobehub.com/?settings={\"keyVaults\":{\"openai\":{\"apiKey\":\"{key}\",\"baseURL\":\"{address}/v1\"}}}",
	},
	{
		"AI as Workspace": "https://aiaw.app/set-provider?provider={\"type\":\"openai\",\"settings\":{\"apiKey\":\"{key}\",\"baseURL\":\"{address}/v1\",\"compatibility\":\"strict\"}}",
	},
	{
		"AMA Chat": "ama://set-api-key?server={address}&key={key}",
	},
	{
		"OpenCat": "opencat://team/join?domain={address}&token={key}",
	},
}

func UpdateChatsByJsonString(jsonString string) error {
	Chats = make([]map[string]string, 0)
	if err := common.Unmarshal([]byte(jsonString), &Chats); err != nil {
		return err
	}
	for _, chat := range Chats {
		for old, current := range map[string]string{
			"\u6d41\u7545\u9605\u8bfb":           "FlowRead",
			"Lobe Chat \u5b98\u65b9\u793a\u4f8b": "Lobe Chat official demo",
			"AMA \u95ee\u5929":                   "AMA Chat",
		} {
			if link, ok := chat[old]; ok {
				if _, exists := chat[current]; !exists {
					chat[current] = link
				}
				delete(chat, old)
			}
		}
	}
	return nil
}

func Chats2JsonString() string {
	jsonBytes, err := common.Marshal(Chats)
	if err != nil {
		common.SysLog("error marshalling chats: " + err.Error())
		return "[]"
	}
	return string(jsonBytes)
}
