package model

import (
	"regexp"
	"strings"
	"unicode"
)

// Compatibility input for built-in historical audit templates. This conversion
// changes presentation only; ledger rows and interpolated customer values remain intact.
var legacyLogTemplates = [][2]string{
	{"\u7ba1\u7406\u5458\u91cd\u7f6e\u8ba2\u9605\u5957\u9910 %s\uff08ID: %d\uff09\u989d\u5ea6", "Administrator reset the quota for subscription plan %s (ID: %d)"},
	{"\u7528\u6237\u7b7e\u5230\uff0c\u83b7\u5f97\u989d\u5ea6 %s", "Daily check-in reward: %s credits"},
	{"\u4f7f\u7528\u5728\u7ebf\u5145\u503c\u6210\u529f\uff0c\u5145\u503c\u91d1\u989d: %v\uff0c\u652f\u4ed8\u91d1\u989d\uff1a%f", "Online top-up completed. Credits: %v, amount paid: %f"},
	{"\u54cd\u5e94\u65f6\u95f4 %.2fs \u8d85\u8fc7\u9608\u503c %.2fs", "Response time %.2fs exceeds the %.2fs threshold"},
	{"\u901a\u7528\u5b89\u5168\u9a8c\u8bc1\u6210\u529f (\u9a8c\u8bc1\u65b9\u5f0f: 2FA)", "Security verification completed (method: 2FA)"},
	{"\u91cd\u8bd5\uff1a%s", "Retry: %s"},
	{"\u5f00\u59cb\u8bbe\u7f6e\u4e24\u6b65\u9a8c\u8bc1", "Started two-factor authentication setup"},
	{"\u6210\u529f\u542f\u7528\u4e24\u6b65\u9a8c\u8bc1", "Enabled two-factor authentication"},
	{"\u7981\u7528\u4e24\u6b65\u9a8c\u8bc1", "Disabled two-factor authentication"},
	{"\u91cd\u65b0\u751f\u6210\u4e24\u6b65\u9a8c\u8bc1\u5907\u7528\u7801", "Regenerated two-factor authentication backup codes"},
	{"\u64cd\u4f5c %s", "Operation %s"},
	{"%s\uff0c\u6309\u6b21\u8ba1\u8d39", "%s, billed per request"},
	{"%s, \u8ba1\u7b97\u53c2\u6570\uff1a%s", "%s, billing parameters: %s"},
	{"token\u91cd\u7b97\uff1atokens=%d, modelRatio=%.2f, groupRatio=%.2f, otherMultiplier=%.4f", "Token recalculation: tokens=%d, modelRatio=%.2f, groupRatio=%.2f, otherMultiplier=%.4f"},
	{"\u6a21\u578b\u500d\u7387 %.2f\uff0c\u8865\u5168\u500d\u7387 %.2f\uff0c\u97f3\u9891\u500d\u7387 %.2f\uff0c\u97f3\u9891\u8865\u5168\u500d\u7387 %.2f\uff0c\u5206\u7ec4\u500d\u7387 %.2f", "Model ratio %.2f, completion ratio %.2f, audio ratio %.2f, audio completion ratio %.2f, group ratio %.2f"},
	{"\u6a21\u578b\u4ef7\u683c %.2f\uff0c\u5206\u7ec4\u500d\u7387 %.2f", "Model price %.2f, group ratio %.2f"},
	{"\uff08\u53ef\u80fd\u662f\u4e0a\u6e38\u8d85\u65f6\uff09", "(possible upstream timeout)"},
	{"\u4efb\u52a1\u8d85\u65f6\uff08%d\u5206\u949f\uff09", "Task timed out (%d minutes)"},
	{"\u4efb\u52a1\u8d85\u65f6\uff08\u65e7\u7cfb\u7edf\u9057\u7559\u4efb\u52a1\uff0c\u4e0d\u8fdb\u884c\u9000\u6b3e\uff0c\u8bf7\u8054\u7cfb\u7ba1\u7406\u5458\uff09", "Task timed out (legacy task; no automatic refund). Please contact the administrator."},
	{"adaptor\u8ba1\u8d39\u8c03\u6574", "Adapter billing adjustment"},
	{"\u4e0a\u6e38\u65e0\u8ba1\u8d39\u4fe1\u606f", "No upstream billing information"},
	{"%s \u8c03\u7528 %d \u6b21\uff0c\u8c03\u7528\u82b1\u8d39 %s", "%s called %d times, cost %s"},
	{"\u4e0a\u6e38\u6ca1\u6709\u8fd4\u56de\u8ba1\u8d39\u4fe1\u606f\uff0c\u65e0\u6cd5\u6263\u8d39\uff08\u53ef\u80fd\u662f\u4e0a\u6e38\u8d85\u65f6\uff09", "The upstream provider returned no billing information. Unable to charge (possible upstream timeout)."},
	{"\u6a21\u578b %s", "Model %s"},
	{"\u8ba2\u9605\u8d2d\u4e70\u6210\u529f\uff0c\u5957\u9910: %s\uff0c\u652f\u4ed8\u91d1\u989d: %.2f\uff0c\u652f\u4ed8\u65b9\u5f0f: %s", "Subscription purchased. Plan: %s, amount paid: %.2f, payment method: %s"},
	{"\u7528\u6237\u5206\u7ec4\u5c06\u5347\u7ea7\u5230 %s", "User group will be upgraded to %s"},
	{"\u4f7f\u7528\u4f59\u989d\u8d2d\u4e70\u8ba2\u9605\u6210\u529f\uff0c\u5957\u9910: %s\uff0c\u652f\u4ed8\u91d1\u989d: %.2f\uff0c\u6263\u9664\u989d\u5ea6: %d", "Subscription purchased with account balance. Plan: %s, amount paid: %.2f, quota deducted: %d"},
	{"\u7528\u6237\u5206\u7ec4\u5c06\u56de\u9000\u5230 %s", "User group will revert to %s"},
	{"\u65b0\u7528\u6237\u6ce8\u518c\u8d60\u9001 %s", "New user registration reward: %s"},
	{"\u4f7f\u7528\u9080\u8bf7\u7801\u8d60\u9001 %s", "Referral code reward: %s"},
	{"\u9080\u8bf7\u7528\u6237\u8d60\u9001 %s", "User referral reward: %s"},
	{"\u4f7f\u7528\u5728\u7ebf\u5145\u503c\u6210\u529f\uff0c\u5145\u503c\u91d1\u989d: %v\uff0c\u652f\u4ed8\u91d1\u989d\uff1a%d", "Online top-up completed. Credits: %v, amount paid: %d"},
	{"\u7ba1\u7406\u5458\u8865\u5355\u6210\u529f\uff0c\u5145\u503c\u91d1\u989d: %v\uff0c\u652f\u4ed8\u91d1\u989d\uff1a%f", "Administrator completed the order. Credits: %v, amount paid: %f"},
	{"\u4f7f\u7528Creem\u5145\u503c\u6210\u529f\uff0c\u5145\u503c\u989d\u5ea6: %v\uff0c\u652f\u4ed8\u91d1\u989d\uff1a%.2f", "Creem top-up completed. Credits: %v, amount paid: %.2f"},
	{"Waffo\u5145\u503c\u6210\u529f\uff0c\u5145\u503c\u989d\u5ea6: %v\uff0c\u652f\u4ed8\u91d1\u989d: %.2f", "Waffo top-up completed. Credits: %v, amount paid: %.2f"},
	{"Waffo Pancake\u5145\u503c\u6210\u529f\uff0c\u5145\u503c\u989d\u5ea6: %v\uff0c\u652f\u4ed8\u91d1\u989d: %.2f", "Waffo Pancake top-up completed. Credits: %v, amount paid: %.2f"},
	{"\u901a\u8fc7\u5151\u6362\u7801\u5145\u503c %s\uff0c\u5151\u6362\u7801ID %d", "Redeemed %s credits with code ID %d"},
	{"\u7528\u6237\u989d\u5ea6\u4e0d\u8db3, \u5269\u4f59\u989d\u5ea6: %s", "Insufficient quota. Remaining balance: %s"},
	{"\u9884\u6263\u8d39\u989d\u5ea6\u5931\u8d25, \u7528\u6237\u5269\u4f59\u989d\u5ea6: %s, \u9700\u8981\u9884\u6263\u8d39\u989d\u5ea6: %s", "Quota reservation failed. Remaining balance: %s, required reservation: %s"},
	{"\u6a21\u578b\u56fa\u5b9a\u4ef7\u683c %.2f\uff0c\u5206\u7ec4\u500d\u7387 %.2f\uff0c\u64cd\u4f5c %s", "Fixed model price %.2f, group ratio %.2f, operation %s"},
	{"\u6a21\u578b\u56fa\u5b9a\u4ef7\u683c %.2f\uff0c\u5206\u7ec4\u500d\u7387 %.2f\uff0c\u64cd\u4f5c %s\uff0cID %s", "Fixed model price %.2f, group ratio %.2f, operation %s, ID %s"},
	{"\u5927\u5c0f %s", "Size %s"},
	{"\u54c1\u8d28 %s", "Quality %s"},
	{"\u751f\u6210\u6570\u91cf %d", "Generation count %d"},
}

type legacyLogPattern struct {
	expression  *regexp.Regexp
	outputParts []string
}

var legacyLogPatterns = func() []legacyLogPattern {
	format := regexp.MustCompile(`%[-.0-9]*[a-zA-Z]`)
	patterns := make([]legacyLogPattern, 0, len(legacyLogTemplates))
	for _, pair := range legacyLogTemplates {
		sourceParts := format.Split(pair[0], -1)
		for i := range sourceParts {
			sourceParts[i] = regexp.QuoteMeta(sourceParts[i])
		}
		patterns = append(patterns, legacyLogPattern{
			expression:  regexp.MustCompile("(?s)^" + strings.Join(sourceParts, "(.*?)") + "$"),
			outputParts: format.Split(pair[1], -1),
		})
	}
	return patterns
}()

func normalizeLegacyLogContent(content string) string {
	if strings.IndexFunc(content, func(r rune) bool { return unicode.Is(unicode.Han, r) }) < 0 {
		return content
	}
	for _, pattern := range legacyLogPatterns {
		matches := pattern.expression.FindStringSubmatch(content)
		if len(matches) != len(pattern.outputParts) {
			continue
		}
		var out strings.Builder
		for i, part := range pattern.outputParts {
			out.WriteString(part)
			if i+1 < len(matches) {
				out.WriteString(matches[i+1])
			}
		}
		return out.String()
	}
	return content
}
