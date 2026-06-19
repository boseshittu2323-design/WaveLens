export type StepKind = "call" | "return" | "event" | "storage_read" | "storage_write" | "error";

export interface ExecutionStep {
  index: number;
  kind: StepKind;
  contractId?: string;
  functionName?: string;
  args?: unknown[];
  returnValue?: unknown;
  storageKey?: string;
  storageValue?: unknown;
  gasCost?: number;
  depth: number;
  error?: string;
}

export interface TraceResult {
  hash: string;
  success: boolean;
  ledger: number;
  steps: ExecutionStep[];
  events: { contractId: string; topics: unknown[]; data: unknown }[];
  stateDiff: { contractId: string; key: string; before: unknown; after: unknown }[];
  totalGas: number;
}

export interface AnalysisResult {
  failurePoint?: {
    stepIndex: number;
    kind: string;
    contractId?: string;
    functionName?: string;
    errorMessage: string;
    cause: string;
  };
  warnings: { stepIndex: number; message: string; severity: "low" | "medium" | "high" }[];
  suggestions: string[];
}

export interface FlameNode {
  name: string;
  value: number;
  children: FlameNode[];
  contractId?: string;
}

export interface ProfileResult {
  totalGas: number;
  flamegraph: FlameNode;
  hotspots: {
    contractId: string;
    functionName: string;
    gasCost: number;
    callCount: number;
    sharePercent: number;
  }[];
}
