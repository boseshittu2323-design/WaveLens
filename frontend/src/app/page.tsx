"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { api } from "@/lib/api";
import clsx from "clsx";

export default function HomePage() {
  const [hash, setHash] = useState("");
  const router = useRouter();
  const { data: recent } = useSWR("recent", () => api.recentTraces(10));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = hash.trim();
    if (trimmed.length === 64) router.push(`/tx/${trimmed}`);
  }

  return (
    <div style={{ maxWidth: 800, margin: "0 auto" }}>
      <h1 style={{ fontSize: 24, marginBottom: 8 }}>Transaction Debugger</h1>
      <p style={{ color: "var(--muted)", marginBottom: 24 }}>
        Paste a Soroban transaction hash to inspect execution steps, call stack, state diffs, and performance.
      </p>

      <form onSubmit={submit} style={{ display: "flex", gap: 8, marginBottom: 40 }}>
        <input
          value={hash}
          onChange={(e) => setHash(e.target.value)}
          placeholder="Enter 64-char transaction hash..."
          style={{ flex: 1 }}
          spellCheck={false}
        />
        <button type="submit" style={{ background: "var(--accent)", color: "#000", border: "none", fontWeight: 600 }}>
          Inspect
        </button>
      </form>

      {recent && recent.length > 0 && (
        <>
          <h2 style={{ fontSize: 14, color: "var(--muted)", marginBottom: 12 }}>Recent Traces</h2>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ color: "var(--muted)", textAlign: "left", borderBottom: "1px solid var(--border)" }}>
                <th style={{ padding: "6px 0" }}>Hash</th>
                <th>Ledger</th>
                <th>Status</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((tx) => (
                <tr key={tx.hash} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "8px 0" }}>
                    <a href={`/tx/${tx.hash}`}>{tx.hash.slice(0, 16)}…</a>
                  </td>
                  <td>{tx.ledger}</td>
                  <td>
                    <span className={clsx("badge", tx.success ? "badge-success" : "badge-error")}>
                      {tx.success ? "success" : "failed"}
                    </span>
                  </td>
                  <td style={{ color: "var(--muted)" }}>{new Date(tx.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
