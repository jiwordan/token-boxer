import { FileUsageProvider } from "./fileUsageProvider";
import {
  UsagePayload,
  UsageProvider,
  UsageSnapshot,
  clampPercent
} from "./types";

export class UsageService {
  private readonly claude: UsageProvider;
  private readonly codex: UsageProvider;

  public constructor() {
    this.claude = new FileUsageProvider(
      "claude",
      "Claude Code",
      "claudeUsageFile",
      0
    );
    this.codex = new FileUsageProvider(
      "codex",
      "Codex",
      "codexUsageFile",
      67 * 60 * 1000
    );
  }

  public async getPayload(): Promise<UsagePayload> {
    const [claude, codex] = await Promise.all([
      this.claude.getUsage(),
      this.codex.getUsage()
    ]);

    return {
      updatedAt: new Date().toISOString(),
      combined: combineUsage(claude, codex),
      claude,
      codex
    };
  }
}

function combineUsage(
  claude: UsageSnapshot,
  codex: UsageSnapshot
): UsageSnapshot {
  const leader = claude.usedPercent >= codex.usedPercent ? claude : codex;
  const totalTokens =
    optionalSum(claude.totalTokens, codex.totalTokens) ??
    optionalSum(
      optionalSum(claude.inputTokens, claude.outputTokens),
      optionalSum(codex.inputTokens, codex.outputTokens)
    );

  return {
    provider: "combined",
    label: "Combined",
    usedPercent: Math.round(clampPercent(Math.max(claude.usedPercent, codex.usedPercent))),
    remainingPercent: Math.round(
      clampPercent(Math.min(claude.remainingPercent, codex.remainingPercent))
    ),
    window: leader.window,
    resetAt: leader.resetAt,
    inputTokens: optionalSum(claude.inputTokens, codex.inputTokens),
    outputTokens: optionalSum(claude.outputTokens, codex.outputTokens),
    totalTokens,
    costUsd: optionalSum(claude.costUsd, codex.costUsd),
    burnRatePerMinute: Math.max(
      claude.burnRatePerMinute ?? 0,
      codex.burnRatePerMinute ?? 0
    ),
    confidence:
      claude.confidence === "actual" && codex.confidence === "actual"
        ? "actual"
        : claude.confidence === "mock" && codex.confidence === "mock"
          ? "mock"
          : "estimated",
    source: `Most depleted: ${leader.label}`,
    updatedAt: new Date().toISOString()
  };
}

function optionalSum(
  left: number | undefined,
  right: number | undefined
): number | undefined {
  if (left === undefined && right === undefined) {
    return undefined;
  }

  return (left ?? 0) + (right ?? 0);
}
