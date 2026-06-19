import { TraceResult, ExecutionStep } from "../tracer/decoder";

export interface AnalysisResult {
  failurePoint?: FailurePoint;
  warnings: Warning[];
  suggestions: string[];
}

export interface FailurePoint {
  stepIndex: number;
  kind: string;
  contractId?: string;
  functionName?: string;
  errorMessage: string;
  cause: string;
}

export interface Warning {
  stepIndex: number;
  message: string;
  severity: "low" | "medium" | "high";
}

type Heuristic = {
  match: (step: ExecutionStep, trace: TraceResult) => boolean;
  cause: string;
  suggestion: string;
  severity: "low" | "medium" | "high";
};

const HEURISTICS: Heuristic[] = [
  {
    match: (s) => s.kind === "error" && /insufficient balance/i.test(s.error ?? ""),
    cause: "Contract attempted a transfer exceeding the available token balance.",
    suggestion: "Check that the sender account holds enough tokens before calling transfer. Add a balance assertion before transferring.",
    severity: "high",
  },
  {
    match: (s) => s.kind === "error" && /auth/i.test(s.error ?? ""),
    cause: "Authorization check failed — the invoker does not have the required permissions.",
    suggestion: "Ensure require_auth() is called with the correct address and that the transaction is signed by the required signer.",
    severity: "high",
  },
  {
    match: (s) => s.kind === "error" && /overflow/i.test(s.error ?? ""),
    cause: "Arithmetic overflow detected in contract execution.",
    suggestion: "Use checked arithmetic (checked_add, checked_mul) or validate input ranges before arithmetic operations.",
    severity: "high",
  },
  {
    match: (s) => s.kind === "error" && /not found|missing/i.test(s.error ?? ""),
    cause: "Contract attempted to read storage that does not exist.",
    suggestion: "Guard storage reads with has_key() checks or provide default values using get_or_else().",
    severity: "medium",
  },
  {
    match: (s) => s.kind === "error" && /deadline|expired/i.test(s.error ?? ""),
    cause: "Transaction or contract entry TTL has expired.",
    suggestion: "Extend the TTL of persistent storage entries using extend_ttl() before they expire. Consider automating TTL renewal.",
    severity: "medium",
  },
  {
    match: (_s, trace) => trace.totalGas > 50_000_000,
    cause: "Transaction consumed unusually high CPU instructions.",
    suggestion: "Profile the heaviest call frames and consider caching computed results or breaking the operation into smaller transactions.",
    severity: "low",
  },
];

export function analyzeTrace(trace: TraceResult): AnalysisResult {
  const warnings: Warning[] = [];
  const suggestions: string[] = [];
  let failurePoint: FailurePoint | undefined;

  const errorStep = trace.steps.find((s) => s.kind === "error");
  if (errorStep) {
    for (const h of HEURISTICS) {
      if (h.match(errorStep, trace)) {
        failurePoint = {
          stepIndex: errorStep.index,
          kind: errorStep.kind,
          contractId: errorStep.contractId,
          functionName: errorStep.functionName,
          errorMessage: errorStep.error ?? "unknown error",
          cause: h.cause,
        };
        suggestions.push(h.suggestion);
        break;
      }
    }
    if (!failurePoint) {
      failurePoint = {
        stepIndex: errorStep.index,
        kind: errorStep.kind,
        contractId: errorStep.contractId,
        functionName: errorStep.functionName,
        errorMessage: errorStep.error ?? "unknown error",
        cause: "Execution failed — no matching heuristic found. Review the full call stack for context.",
      };
    }
  }

  // Non-error warnings
  for (const step of trace.steps) {
    for (const h of HEURISTICS) {
      if (step.kind !== "error" && h.match(step, trace)) {
        warnings.push({ stepIndex: step.index, message: h.cause, severity: h.severity });
        if (!suggestions.includes(h.suggestion)) suggestions.push(h.suggestion);
      }
    }
  }

  return { failurePoint, warnings, suggestions };
}
