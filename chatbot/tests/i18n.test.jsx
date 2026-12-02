import React from "react";
import { render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import HomeWelcome from "../src/HomeWelcome";
import ExecutionMachinePicker from "../src/ExecutionMachinePicker";
import { applyChatLanguage, chatT } from "../src/i18n.js";

const key = "loopforge.lang";
const han = /[\u3400-\u9fff]/u;

test("the chatbot uses the shell's persisted language on mount", () => {
  window.localStorage.setItem(key, "en");
  applyChatLanguage();
  expect(document.documentElement.lang).toBe("en");
  expect(document.title).toBe("LoopForge Workspace");
  const { container, rerender } = render(<HomeWelcome />);
  expect(container).toHaveTextContent("Turn ideas into the next step.");
  expect(container.textContent).not.toMatch(han);
  window.localStorage.setItem(key, "zh");
  applyChatLanguage();
  rerender(<HomeWelcome />);
  expect(document.documentElement.lang).toBe("zh-CN");
  expect(container).toHaveTextContent("把想法，变成下一步。");
  expect(chatT("取消", "Cancel")).toBe("取消");
});

test("English runner picker translates UI and preserves user-defined names and selections", async () => {
  window.localStorage.setItem(key, "en");
  const runner = { id: "mac", name: "开发 Mac", status: "online" };
  const chat = { user: { id: 1 }, machinesReady: true, machines: [runner], availableMachines: [runner], defaultRunnerId: "", selectMachine: vi.fn(), refreshMachines: vi.fn() };
  const user = userEvent.setup();
  render(<ExecutionMachinePicker chat={chat} onManage={vi.fn()} />);
  const trigger = screen.getByRole("button", { name: "Execution machine: LoopForge Cloud" });
  expect(trigger).toHaveTextContent("LoopForge Cloud");
  trigger.getBoundingClientRect = () => ({ top: 500, bottom: 528, left: 200, right: 420, width: 220, height: 28 });
  await user.click(trigger);
  const list = screen.getByRole("listbox");
  const cloud = within(list).getByRole("option", { name: /LoopForge Cloud/ });
  expect(cloud.textContent).not.toMatch(han);
  const machine = within(list).getByRole("option", { name: /开发 Mac.*Online/ });
  await user.click(machine);
  expect(chat.selectMachine).toHaveBeenCalledWith("mac");
});
