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
      <div class="battle-sky"></div>
      <div class="battle-card opponent-card">
        <div class="status-name">
          <strong id="opponentName">SANDBAG</strong>
          <span id="windowLabel">5H</span>
        </div>
        <div class="hp-row">
          <span>HP</span>
          <div class="hp-track"><div id="bagMeterFill" class="hp-fill"></div></div>
        </div>
      </div>

      <div class="enemy-platform" aria-hidden="true">
        <div class="sandbag-front">
          <div class="bag-loop"></div>
          <div class="bag-face-highlight"></div>
          <div class="bag-impact bag-impact-one"></div>
          <div class="bag-impact bag-impact-two"></div>
        </div>
      </div>

      <div class="player-platform" aria-hidden="true">
        <div class="boxer-back">
          <div class="boxer-back-head"></div>
          <div class="boxer-back-ear boxer-back-ear-left"></div>
          <div class="boxer-back-ear boxer-back-ear-right"></div>
          <div class="boxer-back-neck"></div>
          <div class="boxer-back-body"></div>
          <div class="boxer-back-arm boxer-back-arm-left"></div>
          <div class="boxer-back-arm boxer-back-arm-right"></div>
          <div class="boxer-back-glove boxer-back-glove-left"></div>
          <div class="boxer-back-glove boxer-back-glove-right"></div>
          <div class="boxer-back-leg boxer-back-leg-left"></div>
          <div class="boxer-back-leg boxer-back-leg-right"></div>
        </div>
      </div>

      <div class="battle-card player-card">
        <div class="status-name">
          <strong>TOKEN BOXER</strong>
          <span id="mainPercent">--% left</span>
        </div>
        <div class="hp-row">
          <span>HP</span>
          <div class="hp-track"><div id="playerMeterFill" class="hp-fill"></div></div>
        </div>
        <div class="xp-row"><div id="xpMeterFill" class="xp-fill"></div></div>
      </div>

      <div class="battle-dialog">
        <div class="dialog-copy">
          <strong>What will Token Boxer track?</strong>
          <span id="mainSource">Waiting for usage data</span>
        </div>
        <div class="command-grid" aria-label="Usage mode">
          <button type="button" data-mode="combined">Combined</button>
          <button type="button" data-mode="claude">Claude</button>
          <button type="button" data-mode="codex">Codex</button>
          <button id="refreshButton" type="button">Refresh</button>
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
