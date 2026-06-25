import * as os from "os";
import * as path from "path";
import { promises as fs } from "fs";
import * as vscode from "vscode";
import { MockUsageProvider } from "./mockUsageProvider";
import {
  ProviderKey,
  UsageProvider,
  UsageSnapshot,
  clampPercent,
  normalizeConfidence,
  normalizeWindow
} from "./types";

type UsageFileShape = {
  usedPercent?: unknown;
  remainingPercent?: unknown;
  window?: unknown;
  resetAt?: unknown;
  inputTokens?: unknown;
  outputTokens?: unknown;
  totalTokens?: unknown;
  costUsd?: unknown;
  confidence?: unknown;
  burnRatePerMinute?: unknown;
  source?: unknown;
};

export class FileUsageProvider implements UsageProvider {
  private readonly fallback: MockUsageProvider;

  public constructor(
    public readonly id: ProviderKey,
    public readonly label: string,
    private readonly configKey: string,
    seedOffsetMs: number
  ) {
    this.fallback = new MockUsageProvider(id, label, seedOffsetMs);
  }

  public async getUsage(): Promise<UsageSnapshot> {
    const configuredPath = vscode.workspace
      .getConfiguration("tokenBoxer")
      .get<string>(this.configKey, "")
      .trim();

    if (!configuredPath) {
      return this.fallback.getUsage();
    }

    try {
      const usagePath = this.resolveUsagePath(configuredPath);
      const raw = await fs.readFile(usagePath, "utf8");
      const parsed = JSON.parse(raw) as UsageFileShape;
      return this.toSnapshot(parsed, usagePath);
    } catch {
      const snapshot = await this.fallback.getUsage();
      return {
        ...snapshot,
        source: `Mock fallback: ${configuredPath}`
      };
    }
  }

  private resolveUsagePath(configuredPath: string): string {
    const expanded = configuredPath.startsWith("~")
      ? path.join(os.homedir(), configuredPath.slice(1))
      : configuredPath;

    if (path.isAbsolute(expanded)) {
      return expanded;
    }

    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (workspaceFolder) {
      return path.join(workspaceFolder.uri.fsPath, expanded);
    }

    return path.resolve(expanded);
  }

  private toSnapshot(data: UsageFileShape, usagePath: string): UsageSnapshot {
    const usedPercent = clampPercent(toNumber(data.usedPercent, 0));
    const remainingFromFile = data.remainingPercent;
    const remainingPercent =
      remainingFromFile === undefined
        ? clampPercent(100 - usedPercent)
        : clampPercent(toNumber(remainingFromFile, 100 - usedPercent));

    return {
      provider: this.id,
      label: this.label,
      usedPercent: Math.round(usedPercent),
      remainingPercent: Math.round(remainingPercent),
      window: normalizeWindow(data.window),
      resetAt: toOptionalString(data.resetAt),
      inputTokens: toOptionalNumber(data.inputTokens),
      outputTokens: toOptionalNumber(data.outputTokens),
      totalTokens: toOptionalNumber(data.totalTokens),
      costUsd: toOptionalNumber(data.costUsd),
      burnRatePerMinute: toOptionalNumber(data.burnRatePerMinute),
      confidence: normalizeConfidence(data.confidence),
      source: toOptionalString(data.source) ?? usagePath,
      updatedAt: new Date().toISOString()
    };
  }
}

function toNumber(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  return fallback;
}

function toOptionalNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  const parsed = toNumber(value, Number.NaN);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function toOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}
