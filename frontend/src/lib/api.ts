import { TraceResult, AnalysisResult, ProfileResult } from "./types";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json();
}

export const api = {
  trace: (hash: string) => get<TraceResult>(`/api/trace/${hash}`),
  analysis: (hash: string) => get<AnalysisResult>(`/api/analysis/${hash}`),
  profile: (hash: string) => get<ProfileResult>(`/api/profile/${hash}`),
  recentTraces: (limit = 20) => get<{ hash: string; ledger: number; success: boolean; created_at: string }[]>(
    `/api/trace?limit=${limit}`
  ),
};
