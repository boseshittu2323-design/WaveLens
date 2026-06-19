"use client";
import { useState } from "react";
import { use } from "react";
import useSWR from "swr";
import { api } from "@/lib/api";
import { ExecutionTimeline } from "@/components/ExecutionTimeline";
import { CallStackTree } from "@/components/CallStackTree";
import { StateDiffViewer } from "@/components/StateDiffViewer";
import { ReplayControls } from "@/components/ReplayControls";
import { FlamegraphChart } from "@/components/FlamegraphChart";
import clsx from "clsx";

type Tab = "timeline" | "callstack" | "state" | "analysis" | "profile";

export default function TxPage({ params }: { params: Promise<{ hash: string }> }) {
  const { hash } = use(params);
  const [tab, setTab] = useState<Tab>("timeline");
  const [activeStep, setActiveStep] = useState(0);

  const { data: trace, error: traceErr } = useSWR(hash ? `trace/${hash}` : null, () => api.trace(hash));
  const { data: analysis } = useSWR(hash && tab === "analysis" ? `analysis/${hash}` : null, () => api.analysis(hash));
  const { data: profile } = useSWR(hash && tab === "profile" ? `profile/${hash}` : null, () => api.profile(hash));

  if (traceErr) return <p style={{ color: "var(--error)" }}>Error: {traceErr.message}</p>;
  if (!trace) return <p style={{ color: "var(--muted)" }}>Loading…</p>;

  const TABS: { id: Tab; label: string }[] = [
    { id: "timeline", label: "Timeline" },
    { id: "callstack", label: "Call Stack" },
    { id: "state", label: "State Diff" },
    { id: "analysis", label: "Analysis" },
    { id: "profile", label: "Flamegraph" },
  ];

  return (
    <div style={{ maxWidth: 1000, margin: "0 auto" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <h1 style={{ fontSize: 14, color: "var(--muted)" }}>
          TX <span style={{ color: "var(--text)" }}>{hash.slice(0, 16)}…{hash.slice(-8)}</span>
        </h1>
        <span className={clsx("badge", trace.success ? "badge-success" : "badge-error")}>
          {trace.success ? "success" : "failed"}
        </span>
        <span style={{ color: "var(--muted)" }}>ledger {trace.ledger}</span>
        <span style={{ color: "var(--muted)", marginLeft: "auto" }}>
          {trace.totalGas.toLocaleString()} gas
        </span>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, marginBottom: 16, borderBottom: "1px solid var(--border)" }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              border: "none",
              borderBottom: tab === t.id ? "2px solid var(--accent)" : "2px solid transparent",
              background: "transparent",
              color: tab === t.id ? "var(--accent)" : "var(--muted)",
              borderRadius: 0,
              padding: "6px 14px",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "timeline" && (
        <>
          <ExecutionTimeline steps={trace.steps} activeIndex={activeStep} onSelect={setActiveStep} />
          <ReplayControls total={trace.steps.length} current={activeStep} onChange={setActiveStep} />
          {trace.steps[activeStep] && (
            <pre style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 6, padding: 12, marginTop: 12, overflow: "auto", fontSize: 12 }}>
              {JSON.stringify(trace.steps[activeStep], null, 2)}
            </pre>
          )}
        </>
      )}

      {tab === "callstack" && <CallStackTree steps={trace.steps} activeIndex={activeStep} />}

      {tab === "state" && <StateDiffViewer stateDiff={trace.stateDiff} />}

      {tab === "analysis" && (
        analysis ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {analysis.failurePoint && (
              <div style={{ background: "#3a1a1a", border: "1px solid var(--error)", borderRadius: 6, padding: 16 }}>
                <div style={{ color: "var(--error)", fontWeight: 700, marginBottom: 6 }}>
                  ✕ Failure at step {analysis.failurePoint.stepIndex} — {analysis.failurePoint.errorMessage}
                </div>
                <div style={{ color: "var(--text)", marginBottom: 6 }}>{analysis.failurePoint.cause}</div>
              </div>
            )}
            {analysis.suggestions.length > 0 && (
              <div>
                <div style={{ color: "var(--muted)", marginBottom: 8 }}>Suggestions</div>
                {analysis.suggestions.map((s, i) => (
                  <div key={i} style={{ padding: "6px 0", borderBottom: "1px solid var(--border)" }}>💡 {s}</div>
                ))}
              </div>
            )}
            {analysis.warnings.map((w, i) => (
              <div key={i} className={clsx("badge", w.severity === "high" ? "badge-error" : w.severity === "medium" ? "badge-warn" : "")}>
                Step {w.stepIndex}: {w.message}
              </div>
            ))}
          </div>
        ) : <p style={{ color: "var(--muted)" }}>Loading analysis…</p>
      )}

      {tab === "profile" && (
        profile ? (
          <div>
            <FlamegraphChart root={profile.flamegraph} />
            <h3 style={{ margin: "16px 0 8px", color: "var(--muted)" }}>Top Gas Consumers</h3>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ color: "var(--muted)", textAlign: "left", borderBottom: "1px solid var(--border)" }}>
                  <th style={{ padding: "4px 8px" }}>Function</th>
                  <th style={{ padding: "4px 8px" }}>Calls</th>
                  <th style={{ padding: "4px 8px" }}>Gas</th>
                  <th style={{ padding: "4px 8px" }}>Share</th>
                </tr>
              </thead>
              <tbody>
                {profile.hotspots.map((h, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "4px 8px" }}>{h.contractId.slice(0, 8)}::{h.functionName}</td>
                    <td style={{ padding: "4px 8px" }}>{h.callCount}</td>
                    <td style={{ padding: "4px 8px" }}>{h.gasCost.toLocaleString()}</td>
                    <td style={{ padding: "4px 8px", color: "var(--warn)" }}>{h.sharePercent.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p style={{ color: "var(--muted)" }}>Loading profile…</p>
      )}
    </div>
  );
}
