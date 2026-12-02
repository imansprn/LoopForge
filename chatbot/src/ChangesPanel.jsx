import { chatT } from "./i18n.js";
import { useEffect, useRef, useState } from "react";
import HarnessIcon from "./HarnessIcon";
import { IconButton } from "./ui";
import { branchCompareUrl } from "./changes";
import "./changes-panel.css";

// Rendering a huge generated file line by line is slower than it is useful.
const MAX_LINES = 2000;
const NO_FILES = [];

function diffRows(patch) {
  const rows = [];
  for (const hunk of patch?.hunks || []) {
    rows.push({ kind: "hunk", header: hunk.header, section: hunk.section });
    for (const line of hunk.lines || []) rows.push(line);
  }
  return rows;
}

function DiffLine({ line }) {
  return (
    <div className={`diff-line is-${line.kind}`}>
      <span className="diff-no" aria-hidden="true">
        {line.kind === "add" ? "" : line.oldNo || ""}
      </span>
      <span className="diff-no" aria-hidden="true">
        {line.kind === "del" ? "" : line.newNo || ""}
      </span>
      <span className="diff-mark" aria-hidden="true">
        {line.kind === "add" ? "+" : line.kind === "del" ? "-" : ""}
      </span>
      <span className="diff-text">{line.text || " "}</span>
    </div>
  );
}

function FileRow({ file, selected, onSelect }) {
  return (
    <button
      type="button"
      className={`change-row ${selected ? "is-selected" : ""}`}
      onClick={onSelect}
      title={file.path}
      aria-current={selected ? "true" : undefined}
    >
      <span className={`change-status is-${file.status}`} aria-label={file.label}>
        {file.status}
      </span>
      <span className="change-copy">
        <strong>{file.name}</strong>
        <small>{file.dir || file.repository || chatT("工作区根目录", "Workspace root")}</small>
      </span>
      <span className="change-stat">
        {file.additions ? <i className="is-add">+{file.additions}</i> : null}
        {file.deletions ? <i className="is-del">−{file.deletions}</i> : null}
        {file.untracked ? <i className="is-new">{chatT("未跟踪", "Untracked")}</i> : null}
      </span>
      <HarnessIcon name="chevron-right" size={13} className="change-row-arrow" />
    </button>
  );
}

// What the empty state has to explain: this view only reads the working tree,
// so a session that committed or pushed still shows nothing here. Naming the
// branches and linking to the code host keeps that case from looking like a broken panel.
function BranchEntry({ repository }) {
  const compareUrl = branchCompareUrl(repository);
  if (!repository?.workBranch) return null;
  return (
    <>
      <small className="changes-branch">{chatT("工作分支 ", "Working branch ")}<code>{repository.workBranch}</code>
        {repository.baseBranch && repository.baseBranch !== repository.workBranch ? (
          <>{chatT("，基线 ", ", baseline ")}<code>{repository.baseBranch}</code>
          </>
        ) : null}
      </small>
      {compareUrl ? (
        <a
          className="changes-branch-link"
          href={compareUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <HarnessIcon name="preview-expand" size={13} />{chatT("在代码仓库查看这个分支的改动", "View this branch's changes in the repository")}</a>
      ) : null}
    </>
  );
}

function EmptyChanges({ repository }) {
  return (
    <div className="changes-empty">
      <HarnessIcon name="git" size={24} />
      <p>{chatT("工作区没有未提交改动。", "The workspace has no uncommitted changes.")}</p>
      {repository?.workBranch ? null : (
        <small>{chatT("助手写入或命令修改的文件会出现在这里，相对 HEAD 实时统计。", "Files written by the assistant or modified by commands appear here, compared with HEAD in real time.")}</small>
      )}
      <small>{chatT("已提交或已推送的改动不计入这里。", "Committed or pushed changes are not counted here.")}</small>
      <BranchEntry repository={repository} />
    </div>
  );
}

// The "改动" view of the conversation side panel: every file the agent touched
// in the workspace, with a line-by-line diff. The workspace git state is the
// source of truth, so files changed by shell commands show up too.
export default function ChangesPanel({ changes }) {
  const [selectedPath, setSelectedPath] = useState("");
  const [patches, setPatches] = useState({});
  const [loadingPath, setLoadingPath] = useState("");
  const [error, setError] = useState("");
  const inflight = useRef(new Set());
  const files = changes?.files || NO_FILES;
  const selected = files.find((file) => file.path === selectedPath) || null;
  const loadFile = changes?.loadFile;
  // The run records its own branches; the workspace payload only carries names.
  const repository = changes?.repositories?.[0] || null;

  useEffect(() => {
    if (selectedPath && !selected) setSelectedPath("");
  }, [selectedPath, selected]);

  useEffect(() => {
    if (!selected || selected.patch || patches[selected.path]) return;
    if (inflight.current.has(selected.path)) return;
    if (!loadFile) return;
    inflight.current.add(selected.path);
    setLoadingPath(selected.path);
    setError("");
    loadFile(selected)
      .then((patch) => {
        setPatches((previous) => ({ ...previous, [selected.path]: patch }));
      })
      .catch((reason) => setError(reason.message))
      .finally(() => {
        inflight.current.delete(selected.path);
        setLoadingPath("");
      });
  }, [selected, patches, loadFile]);

  const status = changes?.status || "idle";
  const toolbar = (
    <div className="changes-toolbar">
      <span className="changes-summary">
        {files.length ? (
          <>
            <strong>{files.length}</strong>{chatT(" 个文件", " files")}<i className="is-add">+{changes.additions || 0}</i>
            <i className="is-del">−{changes.deletions || 0}</i>
          </>
        ) : (
          chatT("相对 HEAD", "Compared with HEAD")
        )}
      </span>
      <IconButton label={chatT("刷新改动", "Refresh changes")} onClick={changes?.refresh}>
        <HarnessIcon name="refresh" size={14} />
      </IconButton>
    </div>
  );

  if (selected) {
    const patch = selected.patch || patches[selected.path] || null;
    const rows = diffRows(patch);
    const shown = rows.length > MAX_LINES ? rows.slice(0, MAX_LINES) : rows;
    return (
      <div className="changes-panel is-detail">
        <div className="changes-detail-bar">
          <button
            type="button"
            className="changes-back"
            onClick={() => setSelectedPath("")}
          >
            <HarnessIcon name="chevron-left" size={13} />
            <span>{chatT("返回改动列表", "Back to changes")}</span>
          </button>
          <span className="changes-detail-path" title={selected.path}>
            {selected.path}
          </span>
        </div>
        <div className="changes-diff">
          {loadingPath === selected.path ? (
            <p className="changes-note">{chatT("正在读取改动…", "Loading changes…")}</p>
          ) : error ? (
            <p className="changes-note is-error" role="alert">
              {error}
            </p>
          ) : !patch ? (
            <p className="changes-note">{chatT("这个文件没有可展示的文本改动（可能是二进制文件或内容过大）。", "This file has no text changes to display (it may be binary or too large).")}</p>
          ) : patch.binary ? (
            <p className="changes-note">{chatT("二进制文件，无法逐行展示。", "Binary file; a line-by-line diff is unavailable.")}</p>
          ) : rows.length ? (
            <>
              {selected.untracked ? (
                <p className="changes-note">{chatT("该文件尚未纳入 git，下面是它的完整内容。", "This file is not tracked by Git; its full contents are shown below.")}</p>
              ) : null}
              <div className="diff-body">
                {shown.map((row, index) =>
                  row.kind === "hunk" ? (
                    <div className="diff-hunk" key={`h${index}`}>
                      <span>{row.header}</span>
                      {row.section ? <em>{row.section}</em> : null}
                    </div>
                  ) : (
                    <DiffLine key={`l${index}`} line={row} />
                  ),
                )}
              </div>
              {rows.length > shown.length ? (
                <p className="changes-note">{chatT("改动较大，仅展示前 ", "Large diff; showing the first ")}{MAX_LINES}{chatT(" 行（共 ", " lines (of ")}{rows.length}{chatT(" 行）。", " lines).")}</p>
              ) : null}
            </>
          ) : (
            <p className="changes-note">{chatT("这个文件没有内容差异。", "This file has no content differences.")}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="changes-panel">
      {toolbar}
      {changes?.warning ? (
        <p className="changes-note is-error" role="alert">
          {changes.warning}
        </p>
      ) : null}
      {status === "loading" ? (
        <p className="changes-note">{chatT("正在读取工作区改动…", "Loading workspace changes…")}</p>
      ) : status === "unavailable" || status === "error" ? (
        <div className="changes-empty">
          <HarnessIcon name="git" size={24} />
          <p>{changes?.reason || chatT("工作区不可用。", "Workspace unavailable.")}</p>
          <small>{chatT("工作区可用后，这里会显示本次会话的改动。", "Changes from this conversation will appear when the workspace is available.")}</small>
          {status === "unavailable" ? <BranchEntry repository={repository} /> : null}
        </div>
      ) : status === "idle" ? (
        <div className="changes-empty">
          <HarnessIcon name="git" size={24} />
          <p>{chatT("这个会话还没有工作区。", "This conversation has no workspace yet.")}</p>
          <small>{chatT("助手开始改代码后，改动会出现在这里。", "Changes appear here when the assistant starts editing code.")}</small>
        </div>
      ) : files.length ? (
        <div className="changes-list" role="list">
          {files.map((file) => (
            <FileRow
              key={file.path}
              file={file}
              selected={file.path === selectedPath}
              onSelect={() => setSelectedPath(file.path)}
            />
          ))}
        </div>
      ) : (
        <EmptyChanges repository={repository} />
      )}
      {changes?.truncated ? (
        <p className="changes-note">{chatT("改动内容超过预览上限，部分文件的行数统计可能不完整。", "Changes exceed the preview limit; line counts may be incomplete for some files.")}</p>
      ) : null}
      <p className="changes-footnote">{chatT("只统计相对 HEAD 的未提交改动，包含命令修改的文件；提交 MR 前请逐项核对。", "Only uncommitted changes relative to HEAD are counted, including files changed by commands. Review each before submitting an MR.")}</p>
    </div>
  );
}
