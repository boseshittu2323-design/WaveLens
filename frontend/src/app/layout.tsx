import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WaveLens — Soroban Debugger",
  description: "Observability toolkit for Soroban smart contracts",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header style={{ borderBottom: "1px solid var(--border)", padding: "12px 24px", display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ color: "var(--accent)", fontWeight: 700, fontSize: 16 }}>⬡ WaveLens</span>
          <span style={{ color: "var(--muted)" }}>Soroban Observability</span>
        </header>
        <main style={{ padding: "24px" }}>{children}</main>
      </body>
    </html>
  );
}
