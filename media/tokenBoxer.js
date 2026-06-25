(function () {
  const vscode = acquireVsCodeApi();
  const state = vscode.getState() || {};
  let mode = state.mode || document.getElementById("app").dataset.mode || "combined";
  let payload;
  let attackTimer;

  const app = document.getElementById("app");
  const arena = document.getElementById("arena");
  const buttons = Array.from(document.querySelectorAll("[data-mode]"));
  const refreshButton = document.getElementById("refreshButton");

  refreshButton.addEventListener("click", function () {
    vscode.postMessage({ type: "ready" });
  });

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      mode = button.dataset.mode;
      vscode.setState({ mode: mode });
      render();
    });
  });

  window.addEventListener("message", function (event) {
    if (!event.data) {
      return;
    }

    if (event.data.type === "previewAttack") {
      playAttack(event.data.attack);
      return;
    }

    if (event.data.type !== "usage") {
      return;
    }

    const previousPayload = payload;
    payload = event.data.payload;
    render(getAttackType(previousPayload, payload));
  });

  function render(attackType) {
    updateModeButtons();

    if (!payload) {
      return;
    }

    const active = payload[mode] || payload.combined;
    const remaining = clamp(active.remainingPercent);
    const used = clamp(active.usedPercent);
    const intensity = getIntensity(remaining);
    const resetText = formatReset(active.resetAt);

    arena.classList.remove(
      "intensity-low",
      "intensity-mid",
      "intensity-high",
      "intensity-danger"
    );
    arena.classList.add(intensity);

    document.getElementById("bagMeterFill").style.width = remaining + "%";
    document.getElementById("opponentName").textContent =
      mode === "combined" ? "SANDBAG" : active.label.toUpperCase();
    document.getElementById("mainPercent").textContent = remaining + "% left";
    document.getElementById("mainSource").textContent =
      active.label + " | " + used + "% used | " + active.source;
    document.getElementById("windowLabel").textContent =
      active.window.toUpperCase() + " window | " + formatUpdated(active.updatedAt);
    document.getElementById("resetInline").textContent = "RESET " + resetText;
    document.getElementById("tokenCount").textContent = formatTokens(active.totalTokens);
    document.getElementById("resetAt").textContent = resetText;
    document.getElementById("confidence").textContent = active.confidence;

    renderProvider("claude", payload.claude);
    renderProvider("codex", payload.codex);

    if (attackType && attackType !== "idle") {
      playAttack(attackType);
    }
  }

  function renderProvider(key, snapshot) {
    const remaining = clamp(snapshot.remainingPercent);
    document.getElementById(key + "Meter").style.width = remaining + "%";
    document.getElementById(key + "Percent").textContent = remaining + "% left";
  }

  function updateModeButtons() {
    app.dataset.mode = mode;
    buttons.forEach(function (button) {
      button.classList.toggle("active", button.dataset.mode === mode);
    });
  }

  function getIntensity(remaining) {
    if (remaining <= 10) {
      return "intensity-danger";
    }

    if (remaining <= 25) {
      return "intensity-high";
    }

    if (remaining <= 55) {
      return "intensity-mid";
    }

    return "intensity-low";
  }

  function getAttackType(previousPayload, nextPayload) {
    if (!previousPayload || !nextPayload) {
      return "idle";
    }

    const previous = previousPayload[mode] || previousPayload.combined;
    const next = nextPayload[mode] || nextPayload.combined;
    const remaining = clamp(next.remainingPercent);
    const tokenDelta = getPositiveDelta(previous.totalTokens, next.totalTokens);
    const percentDelta = getPositiveDelta(previous.usedPercent, next.usedPercent);

    if (tokenDelta <= 0 && percentDelta <= 0) {
      return "idle";
    }

    if (remaining <= 10 || tokenDelta >= 8000 || percentDelta >= 8) {
      return "uppercut";
    }

    if (remaining <= 25 || tokenDelta >= 3500 || percentDelta >= 4) {
      return "hook";
    }

    if (tokenDelta >= 900 || percentDelta >= 2) {
      return "one-two";
    }

    return "jab";
  }

  function getPositiveDelta(previous, next) {
    const previousNumber = Number(previous);
    const nextNumber = Number(next);

    if (!Number.isFinite(previousNumber) || !Number.isFinite(nextNumber)) {
      return 0;
    }

    return Math.max(0, nextNumber - previousNumber);
  }

  function playAttack(type) {
    const attackClasses = [
      "attack-jab",
      "attack-one-two",
      "attack-hook",
      "attack-uppercut"
    ];
    const duration = {
      jab: 360,
      "one-two": 680,
      hook: 820,
      uppercut: 980
    }[type] || 360;

    if (attackTimer) {
      clearTimeout(attackTimer);
    }

    arena.classList.remove.apply(arena.classList, attackClasses);
    void arena.offsetWidth;
    arena.classList.add("attack-" + type);
    document.getElementById("attackCaption").textContent = {
      jab: "JAB!",
      "one-two": "ONE-TWO!",
      hook: "HOOK!",
      uppercut: "UPPERCUT!"
    }[type] || "";

    attackTimer = setTimeout(function () {
      arena.classList.remove.apply(arena.classList, attackClasses);
      document.getElementById("attackCaption").textContent = "";
    }, duration);
  }

  function clamp(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) {
      return 0;
    }

    return Math.max(0, Math.min(100, Math.round(number)));
  }

  function formatTokens(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) {
      return "--";
    }

    if (number >= 1000000) {
      return (number / 1000000).toFixed(1) + "M";
    }

    if (number >= 1000) {
      return (number / 1000).toFixed(1) + "K";
    }

    return String(Math.round(number));
  }

  function formatReset(value) {
    if (!value) {
      return "--";
    }

    const resetTime = new Date(value);
    if (Number.isNaN(resetTime.getTime())) {
      return "--";
    }

    const diffMs = resetTime.getTime() - Date.now();
    if (diffMs <= 0) {
      return "now";
    }

    const totalMinutes = Math.ceil(diffMs / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours <= 0) {
      return minutes + "m";
    }

    return hours + "h " + minutes + "m";
  }

  function formatUpdated(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "not updated";
    }

    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  updateModeButtons();
  vscode.postMessage({ type: "ready" });
})();
