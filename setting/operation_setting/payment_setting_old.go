/**
此文件为旧版支付设置文件，如需增加新的参数、变量等，请在 payment_setting.go 中添加
This file is the old version of the payment settings file. If you need to add new parameters, variables, etc., please add them in payment_setting.go
*/

package operation_setting

import (
	"github.com/QuantumNous/new-api/common"
)

var PayAddress = ""
var CustomCallbackAddress = ""
var EpayId = ""
var EpayKey = ""
var Price = 7.3
var MinTopUp = 1
var USDExchangeRate = 7.3

var PayMethods = []map[string]string{
	{
		"name": "Alipay",
		"icon": "SiAlipay",
		"type": "alipay",
	},
	{
		"name": "WeChat Pay",
		"icon": "SiWechat",
		"type": "wxpay",
	},
	{
		"name":      "Custom 1",
		"icon":      "LuCreditCard",
		"type":      "custom1",
		"min_topup": "50",
	},
}

func UpdatePayMethodsByJsonString(jsonString string) error {
	PayMethods = make([]map[string]string, 0)
	if err := common.Unmarshal([]byte(jsonString), &PayMethods); err != nil {
		return err
	}
	for _, method := range PayMethods {
		switch method["name"] {
		case "\u652f\u4ed8\u5b9d":
			method["name"] = "Alipay"
		case "\u5fae\u4fe1":
			method["name"] = "WeChat Pay"
		case "\u81ea\u5b9a\u4e491":
			method["name"] = "Custom 1"
		}
	}
	return nil
}

func PayMethods2JsonString() string {
	jsonBytes, err := common.Marshal(PayMethods)
	if err != nil {
		return "[]"
	}
	return string(jsonBytes)
}

func ContainsPayMethod(method string) bool {
	for _, payMethod := range PayMethods {
		if payMethod["type"] == method {
			return true
		}
	}
	return false
}
