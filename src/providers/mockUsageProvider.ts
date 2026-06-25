import {
  ProviderKey,
  UsageProvider,
  UsageSnapshot,
  clampPercent
} from "./types";

export class MockUsageProvider implements UsageProvider {
  public constructor(
    public readonly id: ProviderKey,
    public readonly label: string,
    private readonly seedOffsetMs: number
  ) {}

  public async getUsage(): Promise<UsageSnapshot> {
    const now = Date.now();
    const windowMs = 5 * 60 * 60 * 1000;
    const elapsedMs = (now + this.seedOffsetMs) % windowMs;
    const progress = elapsedMs / windowMs;
    const wave = (Math.sin(now / 600000 + this.seedOffsetMs / 1000) + 1) * 6;
    const usedPercent = Math.round(clampPercent(9 + progress * 76 + wave));
    const remainingPercent = Math.round(clampPercent(100 - usedPercent));
    const resetAt = new Date(now + (windowMs - elapsedMs)).toISOString();
    const tokenBase = this.id === "claude" ? 1800 : 1450;
    const totalTokens = Math.round(usedPercent * tokenBase);

    return {
      provider: this.id,
      label: this.label,
      usedPercent,
      remainingPercent,
      window: "5h",
      resetAt,
      inputTokens: Math.round(totalTokens * 0.78),
      outputTokens: Math.round(totalTokens * 0.22),
      totalTokens,
      burnRatePerMinute: Number((usedPercent / 300).toFixed(3)),
      confidence: "mock",
      source: "Mock usage",
      updatedAt: new Date(now).toISOString()
    };
  }
}
