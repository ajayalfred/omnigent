// Renderer logic for the Arca connect console (see index.html for the page
// and src/arca_connect_window.js for the flow + trust model). Talks only to
// the narrow `window.arcaConnect` bridge exposed by arca_connect_preload.js.
"use strict";

const serverEl = document.getElementById("server");
const titleEl = document.getElementById("title");
const introEl = document.getElementById("intro");
const commandEl = document.getElementById("command");
const terminalEl = document.getElementById("terminal");
const statusEl = document.getElementById("status");
const confirmBtn = document.getElementById("confirm");
const cancelBtn = document.getElementById("cancel");
const dismissCountdownEl = document.getElementById("dismiss-countdown");
let dismissTimer = null;

function clearDismissCountdown() {
  if (dismissTimer !== null) clearInterval(dismissTimer);
  dismissTimer = null;
}

window.addEventListener("pagehide", clearDismissCountdown);
dismissCountdownEl.addEventListener("click", () => {
  clearDismissCountdown();
  cancelBtn.click();
});

function renderCommand(command) {
  const fragment = document.createDocumentFragment();
  // Keep quoted arguments together and preserve every character for copying.
  const tokens =
    command.match(/\s+|(?:'[^']*'|"(?:\\[\s\S]|[^"\\])*"|\\[\s\S]|[^\s'"\\])+|[\s\S]/g) ?? [];
  let verification = false;
  for (const token of tokens) {
    if (/^\s+$/.test(token)) {
      fragment.append(document.createTextNode(token));
      continue;
    }
    const span = document.createElement("span");
    span.classList.add("command-token");
    if (token === "&&") verification = true;
    if (verification || /^(?:\|\||[;{}|])$/.test(token)) {
      span.classList.add("command-muted");
    } else if (/^['"]?https?:\/\//.test(token)) {
      span.classList.add("command-url");
    } else if (/^--?\w/.test(token)) {
      span.classList.add("command-flag");
    } else if (/^[a-z][\w-]*$/i.test(token)) {
      span.classList.add("command-name");
    }
    span.textContent = token;
    fragment.append(span);
  }
  commandEl.replaceChildren(fragment);
}

let resizeFrame = null;
function resizeToContent() {
  if (resizeFrame !== null) cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = null;
    window.arcaConnect.resizeToContent({
      height: document.body.getBoundingClientRect().height || document.documentElement.scrollHeight,
      phase: document.body.dataset.phase,
    });
  });
}

void document.fonts?.ready.then(resizeToContent).catch(() => {});

window.arcaConnect.onInit(({ serverUrl, command, reason }) => {
  // textContent only: the server URL is remote-influenced data.
  serverEl.textContent = serverUrl;
  renderCommand(command);
  const reconnect = reason === "preview-reconnect";
  titleEl.textContent = reconnect
    ? "Reconnect Arca for this preview?"
    : "Connect your Arca instance?";
  introEl.textContent = reconnect ? "To load this preview, allow " : "Allow ";
  confirmBtn.textContent = reconnect ? "Reconnect" : "Connect";
  resizeToContent();
});

confirmBtn.addEventListener("click", () => {
  window.arcaConnect.confirm();
});
cancelBtn.addEventListener("click", () => {
  if (document.body.dataset.result === "error") {
    confirmBtn.click();
    return;
  }
  window.arcaConnect.cancel();
});

window.arcaConnect.onStarted(({ login, command }) => {
  clearDismissCountdown();
  delete document.body.dataset.result;
  renderCommand(command);
  // Reveal the terminal pane beneath the command.
  document.body.dataset.phase = "running";
  titleEl.textContent = login ? "Sign in to connect" : "Connecting…";
  cancelBtn.textContent = "Cancel connection";
  resizeToContent();
  // Mount the terminal now that its container has real dimensions.
  requestAnimationFrame(() => ensureTerminal());
  // The button itself carries the progress: spinner + "Connecting…".
  confirmBtn.disabled = true;
  confirmBtn.classList.add("loading");
  confirmBtn.textContent = login ? "Signing in…" : "Connecting…";
  statusEl.dataset.kind = "";
  statusEl.textContent = login
    ? "Complete sign-in in your browser. If no browser opened, check that Arca Companion is running. Credentials stay on the Arca instance."
    : "A cold instance can take a few minutes.";
});

// The output pane is a real terminal (xterm.js, read-only), so arca/ssh ANSI
// output — colors, \r progress rewrites, cursor movement — renders exactly as
// it would in a shell. Loaded from the packaged node_modules (UMD globals:
// `Terminal`, `FitAddon`); created lazily on first output since the pane is
// hidden (zero-sized) until the run starts.
let term = null;
let fitAddon = null;

function ensureTerminal() {
  if (term !== null) return term;
  term = new window.Terminal({
    convertEol: true, // ssh output is \n-terminated
    disableStdin: true,
    fontSize: 11,
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    theme: { background: "#0d1117", foreground: "#e6edf3" },
  });
  fitAddon = new window.FitAddon.FitAddon();
  term.loadAddon(fitAddon);
  term.open(terminalEl);
  fitAddon.fit();
  window.addEventListener("resize", () => fitAddon.fit());
  return term;
}

window.arcaConnect.onOutput((text) => {
  const terminal = ensureTerminal();
  terminal.write(text, () => terminal.scrollToBottom());
});

window.arcaConnect.onDone(({ ok, error }) => {
  clearDismissCountdown();
  document.body.dataset.result = ok ? "success" : "error";
  titleEl.textContent = ok ? "Connected!" : "Connection failed";
  statusEl.dataset.kind = ok ? "ok" : "error";
  statusEl.textContent = ok ? "Your host should appear online shortly." : error;
  confirmBtn.classList.remove("loading");
  confirmBtn.hidden = true;
  if (ok) {
    const dismissAt = Date.now() + 10000;
    dismissCountdownEl.textContent = "Dismissing in 10s…";
    dismissTimer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((dismissAt - Date.now()) / 1000));
      if (seconds === 0) {
        clearDismissCountdown();
        cancelBtn.click();
        return;
      }
      dismissCountdownEl.textContent = `Dismissing in ${seconds}s…`;
    }, 1000);
  } else {
    confirmBtn.disabled = false;
    cancelBtn.replaceChildren(
      document.getElementById("retry-button-content").content.cloneNode(true),
    );
  }
  resizeToContent();
});
