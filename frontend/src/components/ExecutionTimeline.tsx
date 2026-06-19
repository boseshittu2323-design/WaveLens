"use client";
import { ExecutionStep } from "@/lib/types";
import clsx from "clsx";

const KIND_COLOR: Record<string, string> = {
  call: "var(--accent)",
  return: "var(--success)",
  event: "var(--warn)",
  storage_write: "#a371f7",
  storage_read: "#79c0ff",
  error: "var(--error)",
};

const KIND_ICON: Record<string, string> = {
  call: "→",
  return: "←",
  event: "◆",
  storage_write: "✎",
  storage_read: "⊙",
  error: "✕",
};

interface Props {
  steps: ExecutionStep[];
  activeIndex: number;
  onSelect: (i: number) => void;
}

export function ExecutionTimeline({ steps, activeIndex, onSelect }: Props) {
  return (
    <div style={{ overflowY: "auto", maxHeight: 400, border: "1px solid var(--border)", borderRadius: 6 }}>
      {steps.map((step) => (
        <div
          key={step.index}
          onClick={() => onSelect(step.index)}
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 8,
            padding: "5px 10px",
            paddingLeft: `${10 + step.depth * 16}px`,
            cursor: "pointer",
            background: step.index === activeIndex ? "var(--surface)" : "transparent",
            borderLeft: step.index === activeIndex ? "2px solid var(--accent)" : "2px solid transparent",
          }}
        >
          <span style={{ color: KIND_COLOR[step.kind] ?? "var(--text)", minWidth: 14, fontWeight: 700 }}>
            {KIND_ICON[step.kind] ?? "·"}
          </span>
          <span style={{ color: "var(--muted)", minWidth: 70 }}>{step.kind}</span>
          <span style={{ color: "var(--text)" }}>
            {step.functionName ?? step.storageKey ?? (step.error ? "error" : "")}
          </span>
          {step.contractId && (
            <span style={{ color: "var(--muted)", marginLeft: "auto", fontSize: 11 }}>
              {step.contractId.slice(0, 8)}…
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
