# Token Boxer

Token Boxer is a VS Code extension concept that shows Claude Code and Codex usage as a boxing bag stamina meter.

The first version includes:

- A VS Code activity-bar view with a boxer and one shared punching bag.
- A status-bar meter showing the most depleted provider.
- `Combined`, `Claude`, and `Codex` display modes.
- JSON-file usage adapters with mock fallback data.

## Run Locally

```bash
npm install
npm run compile
```

Then open this folder in VS Code and press `F5` to launch an Extension Development Host.

## Usage Data

Token Boxer can read provider usage from JSON files configured in VS Code settings:

```json
{
  "tokenBoxer.claudeUsageFile": ".token-boxer/claude.json",
  "tokenBoxer.codexUsageFile": ".token-boxer/codex.json"
}
```

Each file can look like this:

```json
{
  "usedPercent": 63,
  "window": "5h",
  "resetAt": "2026-06-05T14:00:00.000Z",
  "inputTokens": 120000,
  "outputTokens": 28000,
  "totalTokens": 148000,
  "costUsd": 1.42,
  "confidence": "actual"
}
```

If no usage file is configured or readable, Token Boxer shows mock data so the UI remains usable while provider integrations are developed.

## Next Provider Steps

- Claude Code: connect OpenTelemetry or parse exported session usage into the configured JSON file.
- Codex: connect the available usage source for the account or export a local usage snapshot into the configured JSON file.
