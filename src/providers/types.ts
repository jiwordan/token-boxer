export type UsageKey = "combined" | "claude" | "codex";
export type ProviderKey = Exclude<UsageKey, "combined">;
export type UsageWindowName = "5h" | "weekly" | "daily" | "unknown";
export type UsageConfidence = "actual" | "estimated" | "mock";

export interface UsageSnapshot {
  provider: UsageKey;
  label: string;
  usedPercent: number;
  remainingPercent: number;
  window: UsageWindowName;
  updatedAt: string;
  source: string;
  confidence: UsageConfidence;
  resetAt?: string;
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  costUsd?: number;
  burnRatePerMinute?: number;
}

export interface UsagePayload {
  updatedAt: string;
  combined: UsageSnapshot;
  claude: UsageSnapshot;
  codex: UsageSnapshot;
}

export interface UsageProvider {
  readonly id: ProviderKey;
  readonly label: string;
  getUsage(): Promise<UsageSnapshot>;
}

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(100, Math.max(0, value));
}

export function normalizeWindow(value: unknown): UsageWindowName {
  if (value === "5h" || value === "weekly" || value === "daily") {
    return value;
  }

  return "unknown";
}

export function normalizeConfidence(value: unknown): UsageConfidence {
  if (value === "actual" || value === "estimated" || value === "mock") {
    return value;
  }

  return "estimated";
}
