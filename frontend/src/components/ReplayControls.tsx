"use client";

interface Props {
  total: number;
  current: number;
  onChange: (i: number) => void;
}

export function ReplayControls({ total, current, onChange }: Props) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0" }}>
      <button onClick={() => onChange(0)} disabled={current === 0} title="Rewind">⏮</button>
      <button onClick={() => onChange(Math.max(0, current - 1))} disabled={current === 0} title="Step back">‹</button>
      <span style={{ color: "var(--muted)", minWidth: 80, textAlign: "center" }}>
        {current + 1} / {total}
      </span>
      <button onClick={() => onChange(Math.min(total - 1, current + 1))} disabled={current >= total - 1} title="Step forward">›</button>
      <button onClick={() => onChange(total - 1)} disabled={current >= total - 1} title="Skip to end">⏭</button>

      <input
        type="range"
        min={0}
        max={total - 1}
        value={current}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ flex: 1, accentColor: "var(--accent)" }}
      />
    </div>
  );
}
