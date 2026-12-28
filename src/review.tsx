import { useState, type ReactNode } from "react";
import { type PatchFile, patchRows, patchStats } from "./collections.js";

function Counts({ files }: { files: readonly PatchFile[] }) {
  const { added, removed } = patchStats(files);
  return (
    <span className="ply-counts">
      <span>+{added}</span>
      <span>−{removed}</span>
    </span>
  );
}
export function CodeDiff({
  file,
  label = "Proposed changes",
}: {
  file: PatchFile;
  label?: string;
}) {
  return (
    <div className="ply-diff">
      <div className="ply-diff-path">
        <svg
          width="17"
          height="17"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <circle cx="5" cy="5" r="2" />
          <circle cx="15" cy="15" r="2" />
          <path d="M5 7v6a2 2 0 0 0 2 2h3M15 13V7a2 2 0 0 0-2-2h-3" />
        </svg>
        {file.path}
      </div>
      <pre tabIndex={0} role="region" aria-label={label}>
        {patchRows(file).map(({ kind, text, before, after }, i) => (
          <span key={i} data-operation={kind}>
            <i aria-hidden="true">{before}</i>
            <i aria-hidden="true">{after}</i>
            {kind === "add" ? "+" : kind === "remove" ? "−" : " "} {text}
            {"\n"}
          </span>
        ))}
      </pre>
    </div>
  );
}
export function CodeReview({
  files,
  value,
  onChange,
  label = "Changes",
  empty = "No changes",
  children,
}: {
  files: readonly PatchFile[];
  value?: string;
  onChange?: (path: string) => void;
  label?: string;
  empty?: ReactNode;
  children?: ReactNode;
}) {
  const [selected, select] = useState<string>();
  const active = files.find((f) => f.path === (value ?? selected)) ?? files[0];
  return (
    <div role="group" aria-label={label} className="ply-review">
      <div className="ply-review-summary">
        <svg
          width="17"
          height="17"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M7 2h7l4 4v9H7zM3 6H2v12h11v-1" />
        </svg>
        {label}
        <small>{files.length}</small>
        <Counts files={files} />
      </div>
      {files.map((f) => (
        <button
          key={f.path}
          type="button"
          aria-pressed={active === f}
          title={f.path}
          onClick={() => {
            select(f.path);
            onChange?.(f.path);
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 2h8l4 4v12H4zM12 2v5h4M9 10l-2 2 2 2m2-4 2 2-2 2" />
          </svg>
          <span>{f.path}</span>
          <Counts files={[f]} />
        </button>
      ))}
      {active ? <CodeDiff key={active.path} file={active} /> : empty}
      {children}
    </div>
  );
}
