import { chatT } from "./i18n.js";
import React, { useEffect, useRef, useState } from "react";
import HarnessIcon from "./HarnessIcon";
import { SelectMenu } from "./ui";
import { executionLocked } from "./execution-target";
import { sandboxDriverPresentation } from "./SandboxPicker";
import "./execution-machine-picker.css";

export default function ExecutionMachinePicker({ chat, onManage }) {
  const trigger = useRef(null);
  const [open, setOpen] = useState(false);
  const locked = executionLocked(chat.session);
  const disabled = !!(
    chat.busy ||
    chat.machineSaving ||
    chat.readOnly ||
    chat.local ||
    !chat.user ||
    chat.user.isGuest
  );
  useEffect(() => {
    if (disabled || locked) setOpen(false);
  }, [disabled, locked]);

  const execution = chat.session?.executionTarget;
  const runnerId = locked
    ? execution?.pool === "cloud"
      ? ""
      : execution?.runnerId || ""
    : chat.defaultRunnerId || "";
  const machine = chat.machines?.find((row) => row.id === runnerId);
  const known = locked ? !!execution : chat.machinesReady;
  const loadError = locked ? "" : chat.machineError;
  const label = !known
    ? loadError
      ? chatT("执行机器加载失败", "Failed to load execution machines")
      : chatT("加载执行机器…", "Loading execution machines…")
    : runnerId
      ? machine?.name || runnerId
      : chatT("LoopForge 云端", "LoopForge Cloud");
  const online =
    known &&
    (runnerId
      ? machine?.status === "online"
      : chat.cloudPool?.configured
        ? chat.cloudPool.online > 0
        : true);
  const title = locked
    ? loadError || chatT(`当前会话执行机器：${label}。会话已绑定，后续运行始终使用此机器。`, `Current execution machine: ${label}. This conversation is bound to this machine for future runs.`)
    : chat.machineError || chatT("选择执行机器，发送首条消息后固定", "Choose an execution machine; it is locked after the first message");
  const sandbox = chat.workspaceSandbox;
  const sandboxType = sandboxDriverPresentation(sandbox?.driver);
  const sandboxLabel = sandbox?.id ? `${sandboxType.label}-${sandbox.id}` : "";

  if (locked)
    return (
      <span className={`machine-context machine-fixed${sandboxLabel ? " has-sandbox" : ""}`}>
        <span className="machine-name" title={title}>
          <HarnessIcon name="server" size={13} interactive={false} />
          <span>{label}</span>
          <HarnessIcon name="lock" size={11} interactive={false} />
        </span>
        {sandboxLabel ? (
          <span
            className="machine-sandbox"
            title={sandboxLabel}
          >
            <HarnessIcon name={sandboxType.icon} size={13} interactive={false} />
            <span>{sandbox.id}</span>
          </span>
        ) : null}
      </span>
    );

  const options = chat.machinesReady
    ? [
        {
          id: "",
          label: chatT("LoopForge 云端", "LoopForge Cloud"),
          icon: "server",
          description:
            chat.cloudPool?.configured && !chat.cloudPool.online
              ? chatT("暂无在线机器", "No online machines")
              : chatT("平台自动分配", "Automatically assigned by the platform"),
        },
        ...(chat.availableMachines || []).map((row) => ({
          id: row.id,
          label: row.name || row.id,
          icon: "monitor",
          description: [
            row.ownerUserId && row.ownerUserId !== chat.user?.id ? chatT("项目共享", "Shared with project") : "",
            row.status === "online" ? chatT("在线", "Online") : chatT("离线，执行前需启动", "Offline; start before running"),
          ].filter(Boolean).join(" · "),
        })),
      ]
    : [];

  return (
    <span className="menu-anchor machine-context">
      <button
        ref={trigger}
        type="button"
        className="context-pill machine-picker"
        title={title}
        aria-label={chatT(`执行机器：${label}`, `Execution machine: ${label}`)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-busy={chat.machineSaving || undefined}
        disabled={disabled}
        onClick={() => {
          if (!open) void chat.refreshMachines?.();
          setOpen(!open);
        }}
      >
        <HarnessIcon name="server" size={13} interactive={false} />
        <span>{label}</span>
        <i
          className={`connection-dot${online ? " online" : ""}`}
          aria-hidden="true"
        />
        <HarnessIcon name="chevron-down" size={12} interactive={false} />
      </button>
      <SelectMenu
        open={open}
        label={chatT("会话执行机器", "Conversation execution machine")}
        value={chat.defaultRunnerId || ""}
        options={options}
        onSelect={(id) => void chat.selectMachine(id)}
        onClose={() => setOpen(false)}
        anchorRef={trigger}
        searchable
        emptyText={
          chat.machinesReady
            ? chatT("没有匹配的执行机器", "No matching execution machines")
            : chat.machineError
              ? chatT("执行机器加载失败，请重试", "Failed to load execution machines. Try again.")
              : chatT("正在加载执行机器", "Loading execution machines")
        }
        actions={[
          {
            id: "refresh-machines",
            label: chat.machineError ? chatT("重新加载", "Reload") : chatT("刷新机器列表", "Refresh machines"),
            icon: "refresh",
            onSelect: chat.refreshMachines,
          },
          ...(onManage
            ? [
                {
                  id: "manage-machines",
                  label: chatT("管理执行机器", "Manage execution machines"),
                  icon: "settings",
                  onSelect: onManage,
                },
              ]
            : []),
        ]}
      />
    </span>
  );
}
