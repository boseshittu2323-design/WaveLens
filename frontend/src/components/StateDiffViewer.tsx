import { TraceResult } from "@/lib/types";

export function StateDiffViewer({ stateDiff }: { stateDiff: TraceResult["stateDiff"] }) {
  if (stateDiff.length === 0)
    return <p style={{ color: "var(--muted)" }}>No state changes</p>;

  return (
    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
      <thead>
        <tr style={{ color: "var(--muted)", textAlign: "left", borderBottom: "1px solid var(--border)" }}>
          <th style={{ padding: "4px 8px" }}>Contract</th>
          <th style={{ padding: "4px 8px" }}>Key</th>
          <th style={{ padding: "4px 8px" }}>Before</th>
          <th style={{ padding: "4px 8px" }}>After</th>
        </tr>
      </thead>
      <tbody>
        {stateDiff.map((diff, i) => (
          <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
            <td style={{ padding: "4px 8px", color: "var(--muted)" }}>{diff.contractId.slice(0, 8)}…</td>
            <td style={{ padding: "4px 8px" }}>{String(diff.key)}</td>
            <td style={{ padding: "4px 8px", color: "var(--error)" }}>
              {diff.before != null ? JSON.stringify(diff.before) : <em style={{ color: "var(--muted)" }}>∅</em>}
            </td>
            <td style={{ padding: "4px 8px", color: "var(--success)" }}>
              {JSON.stringify(diff.after)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
