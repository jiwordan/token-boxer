import * as vscode from "vscode";
import { UsagePayload, UsageSnapshot } from "./providers/types";
import { UsageService } from "./providers/usageService";
import { TokenBoxerViewProvider } from "./webview/tokenBoxerView";

export function activate(context: vscode.ExtensionContext): void {
  const usageService = new UsageService();
  const viewProvider = new TokenBoxerViewProvider(
    context.extensionUri,
    usageService
  );
  const statusBar = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100
  );

  statusBar.command = "tokenBoxer.openView";
  statusBar.name = "Token Boxer";
  statusBar.text = "$(pulse) Token Boxer";
  statusBar.tooltip = "Token Boxer";
  statusBar.show();

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      TokenBoxerViewProvider.viewType,
      viewProvider
    ),
    statusBar,
    vscode.commands.registerCommand("tokenBoxer.openView", async () => {
      await vscode.commands.executeCommand("workbench.view.explorer");
      await vscode.commands.executeCommand("tokenBoxer.view.focus");
    }),
    vscode.commands.registerCommand("tokenBoxer.refresh", async () => {
      const payload = await viewProvider.refresh();
      updateStatusBar(statusBar, payload);
    }),
    vscode.commands.registerCommand("tokenBoxer.previewJab", async () => {
      await openTokenBoxerView();
      viewProvider.previewAttack("jab");
    }),
    vscode.commands.registerCommand("tokenBoxer.previewOneTwo", async () => {
      await openTokenBoxerView();
      viewProvider.previewAttack("one-two");
    }),
    vscode.commands.registerCommand("tokenBoxer.previewHook", async () => {
      await openTokenBoxerView();
      viewProvider.previewAttack("hook");
    }),
    vscode.commands.registerCommand("tokenBoxer.previewUppercut", async () => {
      await openTokenBoxerView();
      viewProvider.previewAttack("uppercut");
    })
  );

  let timer: NodeJS.Timeout | undefined;

  const refresh = async (): Promise<void> => {
    const payload = await usageService.getPayload();
    viewProvider.publishUsage(payload);
    updateStatusBar(statusBar, payload);
  };

  const startTimer = (): void => {
    if (timer) {
      clearInterval(timer);
    }

    const seconds = vscode.workspace
      .getConfiguration("tokenBoxer")
      .get<number>("refreshIntervalSeconds", 10);
    const intervalMs = Math.max(3, seconds) * 1000;

    timer = setInterval(() => {
      void refresh();
    }, intervalMs);
  };

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration("tokenBoxer")) {
        startTimer();
        void refresh();
      }
    }),
    {
      dispose: () => {
        if (timer) {
          clearInterval(timer);
        }
      }
    }
  );

  startTimer();
  void refresh();

  async function openTokenBoxerView(): Promise<void> {
    await vscode.commands.executeCommand("workbench.view.explorer");
    await vscode.commands.executeCommand("tokenBoxer.view.focus");
  }
}

export function deactivate(): void {}

function updateStatusBar(
  statusBar: vscode.StatusBarItem,
  payload: UsagePayload
): void {
  const active = payload.combined;
  const remaining = Math.round(active.remainingPercent);
  statusBar.text = `$(pulse) Token Boxer ${remaining}% left`;
  statusBar.tooltip = buildTooltip(payload);

  if (remaining <= 10) {
    statusBar.backgroundColor = new vscode.ThemeColor(
      "statusBarItem.errorBackground"
    );
  } else if (remaining <= 25) {
    statusBar.backgroundColor = new vscode.ThemeColor(
      "statusBarItem.warningBackground"
    );
  } else {
    statusBar.backgroundColor = undefined;
  }
}

function buildTooltip(payload: UsagePayload): vscode.MarkdownString {
  const tooltip = new vscode.MarkdownString(undefined, true);
  tooltip.isTrusted = false;
  tooltip.appendMarkdown("**Token Boxer**\n\n");
  tooltip.appendMarkdown(formatProviderLine(payload.claude));
  tooltip.appendMarkdown("\n\n");
  tooltip.appendMarkdown(formatProviderLine(payload.codex));
  tooltip.appendMarkdown("\n\n");
  tooltip.appendMarkdown(`Combined meter follows ${payload.combined.source}.`);
  return tooltip;
}

function formatProviderLine(snapshot: UsageSnapshot): string {
  const remaining = Math.round(snapshot.remainingPercent);
  const used = Math.round(snapshot.usedPercent);
  const tokenText =
    snapshot.totalTokens === undefined
      ? "tokens unknown"
      : `${snapshot.totalTokens.toLocaleString()} tokens`;

  return `- **${snapshot.label}**: ${remaining}% left, ${used}% used, ${tokenText}`;
}
