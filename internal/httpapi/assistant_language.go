package httpapi

import "strings"

// Only supported UI locales are accepted; never interpolate an arbitrary
// request value into model instructions. Missing values keep non-web clients
// independent of a browser's language setting.
func normalizeAssistantLanguage(value string) string {
	switch strings.ToLower(strings.TrimSpace(value)) {
	case "en", "en-us", "en-gb":
		return "en"
	case "zh", "zh-cn", "zh-hans":
		return "zh"
	default:
		return ""
	}
}

func assistantLanguageInstruction(language string) string {
	var preferred string
	switch normalizeAssistantLanguage(language) {
	case "en":
		preferred = "English"
	case "zh":
		preferred = "Simplified Chinese"
	default:
		return ""
	}
	return "\n\nResponse language: " + preferred + ". Use this language for all user-facing replies, progress updates, summaries, explanations, draft messages, and subagent reports, including resumed turns and work in the workspace. Internal handoff acknowledgements remain unchanged. The latest user's explicit request for a different output language takes precedence. Pass this language preference to delegated agents. Do not translate identifiers, commands, code, quoted source text, logs, existing asset names, or other source data unless requested. The language of internal platform instructions and tool results is not the response language.\n"
}
