// Use the same persisted preference as web/boot.js. The shell reloads when
// language changes, so the embedded chatbot reads it again on mount.
export function chatLanguage() {
  try {
    return window.localStorage.getItem("loopforge.lang") === "en" ? "en" : "zh";
  } catch {
    return "zh";
  }
}

// Translate application-owned copy at render time, not React-managed DOM or
// user-authored messages, names, prompts, code, and artifacts.
export function chatT(zh, en) {
  return chatLanguage() === "en" ? en : zh;
}

export function applyChatLanguage() {
  const lang = chatLanguage();
  document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
  document.documentElement.dataset.lang = lang;
  document.title = chatT("LoopForge 工作台", "LoopForge Workspace");
}
