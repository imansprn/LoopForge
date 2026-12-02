import { chatT } from "./i18n.js";
export const referenceTypes = [
  { type: "agent", label: chatT("角色", "Role"), hint: chatT("派给角色去做", "Delegate to a role") },
  { type: "skill", label: chatT("技能", "Skill"), hint: chatT("用这个技能来做", "Use this skill") },
  { type: "issue", label: chatT("需求", "Requirement"), hint: chatT("查找需求与验收条件", "Find requirements and acceptance criteria") },
  { type: "sop", label: "LOOP", hint: chatT("引用工作流程", "Reference a workflow") },
  { type: "run", label: chatT("运行", "Run"), hint: chatT("查看任务执行情况", "View task execution") },
  { type: "repository", label: chatT("仓库", "Repository"), hint: chatT("添加代码仓库上下文", "Add repository context") },
];
export function mentionAt(text, caret, references = []) {
  const before = text.slice(0, caret);
  const match = before.match(/@([^@\n]*)$/);
  if (!match || /[a-z0-9_.+-]/i.test(before[match.index - 1] || ""))
    return null;
  if (references.some((ref) => match[1].startsWith((ref.name || ref.id) + " ")))
    return null;
  return { start: match.index, end: caret, query: match[1] };
}
export function insertMention(text, range, reference) {
  const token = `@${reference.name || reference.id} `;
  return {
    text: text.slice(0, range.start) + token + text.slice(range.end),
    caret: range.start + token.length,
  };
}
