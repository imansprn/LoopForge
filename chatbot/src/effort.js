import { chatT } from "./i18n.js";
const levels = {
  none: { label: chatT("关闭", "Off"), icon: "sparkles", detail: chatT("不使用额外推理。", "No additional reasoning.") },
  thinking: { label: chatT("开启", "On"), icon: "brain", detail: chatT("开启思考模式。", "Enable thinking mode.") },
  minimal: { label: chatT("最低", "Minimal"), icon: "effort-low", detail: chatT("只做最少推理，优先尽快返回。", "Use minimal reasoning for the fastest response.") },
  low: { label: chatT("低", "Low"), icon: "effort-low", detail: chatT("优先响应速度，适合简单问题。", "Prioritize response speed for simple questions.") },
  medium: { label: chatT("中", "Medium"), icon: "effort-medium", detail: chatT("兼顾响应速度与推理深度。", "Balance response speed and reasoning depth.") },
  high: { label: chatT("高", "High"), icon: "brain", detail: chatT("更充分地推理，适合复杂问题。", "Reason more thoroughly for complex questions.") },
  xhigh: { label: chatT("更高", "Extra high"), icon: "search", detail: chatT("投入更多推理时间，适合困难任务。", "Spend more reasoning time on difficult tasks.") },
  max: { label: chatT("最高", "Maximum"), icon: "effort-max", detail: chatT("使用模型支持的最高思考强度，耗时可能更长。", "Use the highest reasoning effort supported by the model; may take longer.") },
  ultra: { label: chatT("极致", "Ultra"), icon: "effort-max", detail: chatT("使用极致推理强度，耗时可能更长。", "Use ultra reasoning effort; may take longer.") },
  ultracode: { label: chatT("极致", "Ultra"), icon: "effort-max", detail: chatT("使用模型的 ultracode 思考强度，耗时可能更长。", "Use the model's ultracode reasoning effort; may take longer.") },
};

export function modelEffort(model, value) {
  return model?.efforts?.includes(value) ? value : "";
}

export function knownEffort(value) {
  return typeof value === "string" && Object.hasOwn(levels, value) ? value : "";
}

export function effortOptions(model) {
  return [
    { id: "", label: chatT("默认", "Default"), icon: "sparkles", detail: chatT("使用当前模型的默认思考强度。", "Use the current model's default reasoning effort.") },
    ...(model?.efforts || []).filter(knownEffort).map((id) => ({ id, ...levels[id] })),
  ];
}
