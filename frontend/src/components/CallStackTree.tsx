"use client";
import { ExecutionStep } from "@/lib/types";

interface StackFrame {
  step: ExecutionStep;
  children: StackFrame[];
}

function buildTree(steps: ExecutionStep[]): StackFrame[] {
  const roots: StackFrame[] = [];
  const stack: StackFrame[] = [];

  for (const step of steps) {
    if (step.kind !== "call" && step.kind !== "return") continue;
    const frame: StackFrame = { step, children: [] };
    if (step.kind === "call") {
      if (stack.length > 0) stack[stack.length - 1].children.push(frame);
      else roots.push(frame);
      stack.push(frame);
    } else {
      stack.pop();
    }
  }
  return roots;
}

function FrameNode({ frame, active }: { frame: StackFrame; active: number }) {
  const isActive = frame.step.index === active;
  return (
    <div style={{ marginLeft: 16 }}>
      <div
        style={{
          padding: "3px 6px",
          borderRadius: 4,
          background: isActive ? "var(--surface)" : "transparent",
          color: isActive ? "var(--accent)" : "var(--text)",
          whiteSpace: "nowrap",
        }}
      >
        <span style={{ color: "var(--muted)" }}>{frame.step.contractId?.slice(0, 8) ?? "?"}::</span>
        {frame.step.functionName ?? "?"}
      </div>
      {frame.children.map((child, i) => (
        <FrameNode key={i} frame={child} active={active} />
      ))}
    </div>
  );
}

export function CallStackTree({ steps, activeIndex }: { steps: ExecutionStep[]; activeIndex: number }) {
  const tree = buildTree(steps);
  if (tree.length === 0) return <p style={{ color: "var(--muted)" }}>No call frames</p>;
  return (
    <div style={{ overflowY: "auto", maxHeight: 300, fontFamily: "monospace" }}>
      {tree.map((frame, i) => <FrameNode key={i} frame={frame} active={activeIndex} />)}
    </div>
  );
}
