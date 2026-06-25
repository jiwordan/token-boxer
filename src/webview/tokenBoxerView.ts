import * as vscode from "vscode";
import { UsagePayload } from "../providers/types";
import { UsageService } from "../providers/usageService";

export class TokenBoxerViewProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = "tokenBoxer.view";

  private view?: vscode.WebviewView;
  private latestPayload?: UsagePayload;

  public constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly usageService: UsageService
  ) {}

  public resolveWebviewView(webviewView: vscode.WebviewView): void {
    this.view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this.extensionUri, "media")
      ]
    };

    webviewView.webview.html = this.getHtml(webviewView.webview);
    webviewView.webview.onDidReceiveMessage(async (message: { type?: string }) => {
      if (message.type === "ready") {
        await this.refresh();
      }
    });

    if (this.latestPayload) {
      this.publishUsage(this.latestPayload);
    }
  }

  public publishUsage(payload: UsagePayload): void {
    this.latestPayload = payload;
    void this.view?.webview.postMessage({
      type: "usage",
      payload
    });
  }

  public async refresh(): Promise<UsagePayload> {
    const payload = await this.usageService.getPayload();
    this.publishUsage(payload);
    return payload;
  }

  public previewAttack(
    attack: "jab" | "one-two" | "hook" | "uppercut"
  ): void {
    void this.view?.webview.postMessage({
      type: "previewAttack",
      attack
    });
  }

  private getHtml(webview: vscode.Webview): string {
    const nonce = getNonce();
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.extensionUri, "media", "tokenBoxer.css")
    );
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.extensionUri, "media", "tokenBoxer.js")
    );
    const defaultMode = vscode.workspace
      .getConfiguration("tokenBoxer")
      .get<string>("defaultMode", "combined");

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource}; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
  <link rel="stylesheet" href="${styleUri}">
  <title>Token Boxer</title>
</head>
<body>
  <main id="app" data-mode="${escapeHtml(defaultMode)}">
    <section id="arena" class="battle-scene intensity-low" aria-label="Token Boxer battle meter">
      <div class="gym-atmosphere"></div>
      <div class="manga-speed-lines" aria-hidden="true"></div>
      <div class="impact-burst" aria-hidden="true"></div>
      <div id="attackCaption" class="attack-caption" aria-hidden="true"></div>
      <div class="gym-hud">
        <div class="hud-topline">
          <div class="hud-provider">
            <span class="live-light"></span>
            <strong id="opponentName">SANDBAG</strong>
          </div>
          <strong id="mainPercent">--% left</strong>
        </div>
        <div class="usage-track">
          <div id="bagMeterFill" class="usage-fill"></div>
        </div>
        <div class="hud-meta">
          <span id="windowLabel">5H window</span>
          <span id="resetInline">RESET --</span>
        </div>
      </div>

      <div class="training-zone" aria-hidden="true">
        <div class="sandbag-front">
          <div class="bag-impact bag-impact-one"></div>
          <div class="bag-impact bag-impact-two"></div>
        </div>
      </div>

      <div class="boxer-zone" aria-hidden="true">
        <div class="boxer-sprite"></div>
      </div>

      <div class="gym-console">
        <div class="console-status">
          <span id="mainSource">Waiting for usage data</span>
        </div>
        <div class="mode-switch" aria-label="Usage mode">
          <button type="button" data-mode="combined">Combined</button>
          <button type="button" data-mode="claude">Claude</button>
          <button type="button" data-mode="codex">Codex</button>
          <button id="refreshButton" class="refresh-button" type="button" aria-label="Refresh" title="Refresh">
            <span class="refresh-mark"></span>
          </button>
        </div>
      </div>
    </section>

    <section class="provider-grid" aria-label="Provider usage">
      <article class="provider-card" data-provider="claude">
        <div class="provider-row">
          <strong>Claude Code</strong>
          <span id="claudePercent">--%</span>
        </div>
        <div class="mini-meter"><div id="claudeMeter" class="mini-meter-fill"></div></div>
      </article>
      <article class="provider-card" data-provider="codex">
        <div class="provider-row">
          <strong>Codex</strong>
          <span id="codexPercent">--%</span>
        </div>
        <div class="mini-meter"><div id="codexMeter" class="mini-meter-fill"></div></div>
      </article>
    </section>

    <section class="stats">
      <div>
        <span>Tokens</span>
        <strong id="tokenCount">--</strong>
      </div>
      <div>
        <span>Reset</span>
        <strong id="resetAt">--</strong>
      </div>
      <div>
        <span>Signal</span>
        <strong id="confidence">--</strong>
      </div>
    </section>
  </main>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}

function getNonce(): string {
  const possible = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let text = "";

  for (let i = 0; i < 32; i += 1) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }

  return text;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
