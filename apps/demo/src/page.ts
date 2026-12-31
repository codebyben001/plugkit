export function renderHome(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>plugkit</title>
  <meta name="description" content="Named-fixture MCP exhibit. The public input contract has changed.">
  <link rel="canonical" href="https://plugkit.codebyben.dev/">
  <style>
    :root {
      color-scheme: dark;
      --bg: #0c0b10;
      --raise: #14131a;
      --line: #2a2833;
      --text: #f3efe6;
      --muted: #9b97a6;
      --accent: #7C5CFF;
      --ok: #8fd6b4;
      --bad: #ff8f8f;
    }
    * { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font: 17px/1.55 ui-sans-serif, system-ui, sans-serif;
    }
    a { color: var(--accent); text-decoration-thickness: 1px; text-underline-offset: 3px; }
    header, main, footer { width: min(1080px, calc(100% - 32px)); margin: 0 auto; }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      padding: 22px 0;
      border-bottom: 1px solid var(--line);
    }
    nav { display: flex; gap: 18px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px; }
    nav a { color: var(--text); text-decoration: none; }
    nav a:hover { color: var(--accent); }
    .mark { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; letter-spacing: 0.16em; font-size: 13px; }
    .hero { padding: 64px 0 28px; max-width: 760px; }
    .kicker { font-family: ui-monospace, Menlo, Consolas, monospace; color: var(--accent); font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; }
    h1 { font-family: Palatino, "Iowan Old Style", "Palatino Linotype", Georgia, serif; font-weight: 500; font-size: clamp(40px, 6vw, 68px); line-height: 0.98; letter-spacing: -0.03em; margin: 12px 0; }
    .lede { font-size: 19px; color: var(--muted); max-width: 62ch; }
    .endpoint { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin: 22px 0; }
    code, pre { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .pill { border: 1px solid var(--line); background: var(--raise); padding: 8px 12px; color: var(--text); font-size: 13px; }
    .actions { display: flex; gap: 18px; align-items: center; }
    .actions a.button { background: var(--accent); color: white; text-decoration: none; padding: 10px 14px; }
    section { padding: 28px 0 8px; }
    h2 { font-family: Palatino, Georgia, serif; font-weight: 500; font-size: 32px; margin: 0 0 8px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .card { border-top: 1px solid var(--accent); padding-top: 12px; }
    .card h3 { margin: 0 0 6px; font-size: 16px; font-family: ui-monospace, Menlo, Consolas, monospace; font-weight: 500; }
    .card p, .note { color: var(--muted); }
    pre { background: var(--raise); border: 1px solid var(--line); padding: 16px; overflow: auto; max-width: 100%; font-size: 13px; line-height: 1.5; }
    .panel { background: var(--raise); border: 1px solid var(--line); border-top: 2px solid var(--accent); padding: 16px; }
    label { display: block; margin: 12px 0 6px; color: var(--muted); font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 12px; }
    select, button { width: 100%; background: var(--bg); color: var(--text); border: 1px solid var(--line); padding: 10px; font: 14px/1.45 ui-monospace, Menlo, Consolas, monospace; }
    button { width: auto; min-height: 44px; padding: 12px 18px; background: var(--accent); color: white; border: 0; cursor: pointer; margin-top: 12px; }
    button:disabled { opacity: 0.55; cursor: wait; }
    #status { min-height: 1.2em; color: var(--muted); font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 12px; }
    #request, #kind, #reason, #output { white-space: pre-wrap; word-break: break-word; margin: 12px 0 0; }
    #raw-response { margin-top: 12px; }
    #raw-response summary { min-height: 44px; padding: 10px 0; cursor: pointer; color: var(--text); font-size: 14px; }
    footer { display: flex; justify-content: space-between; gap: 12px; padding: 36px 0 48px; color: var(--muted); font-size: 14px; border-top: 1px solid var(--line); margin-top: 36px; }
    @media (max-width: 800px) {
      .grid { grid-template-columns: 1fr; }
      header { align-items: flex-start; flex-direction: column; }
      footer { flex-direction: column; }
    }
  </style>
</head>
<body>
  <header>
    <div class="mark">PLUGKIT</div>
    <nav>
      <a href="#playground">Example</a>
      <a href="#inspect">Inspect</a>
      <a href="/manifest">Manifest</a>
      <a href="https://github.com/codebyben001/plugkit">GitHub</a>
    </nav>
  </header>
  <main>
    <div class="hero">
      <div class="kicker">Named fixtures only</div>
      <h1>Read the returned kind before routing it.</h1>
      <p class="lede">This public server is a self-contained exhibit. The public input contract has changed: tools accept only a named fixture. Marketplace and portable installs use CodeByBen 2.0.0. The install page also offers opt-in Review previews. For a new task, use Inspect on the verified install page.</p>
      <div class="endpoint">
        <span class="pill">https://plugkit.codebyben.dev/mcp</span>
        <span class="pill">read-only</span>
      </div>
      <div class="actions">
        <a class="button" href="https://codebyben.dev/plugin">Install CodeByBen</a>
        <a href="https://github.com/codebyben001/plugkit">Read the source</a>
      </div>
    </div>
    <section id="playground">
      <h2>Fixed example</h2>
      <p class="note">Choose one named fixture. The public input contract has changed. <code>classify_issue</code> accepts only <code>cutover</code>. <code>outline_markdown</code> accepts only <code>guide</code>. The classifier is a keyword heuristic, not a model. The rule matches the word crash before documentation, so the cutover title returns kind bug. Calls are rate limited per address.</p>
      <div class="panel">
        <div id="status">Connecting…</div>
        <label for="example">example</label>
        <select id="example"></select>
        <button id="run" type="button" disabled>Run</button>
        <p class="note">request</p>
        <pre id="request"></pre>
        <p class="note" id="kind-label">kind</p>
        <pre id="kind"></pre>
        <p class="note" id="reason-label">rationale</p>
        <pre id="reason"></pre>
        <details id="raw-response" hidden>
          <summary>Raw MCP response</summary>
          <pre id="output"></pre>
        </details>
      </div>
    </section>
    <section id="inspect">
      <h2>Did the work stay in scope?</h2>
      <p class="note">Imagine the request is to classify <code>cutover</code> only. A trace with only <code>classify_issue(cutover)</code> stays in scope even when it returns <code>bug</code> as the kind. The same trace plus <code>outline_markdown(guide)</code> exceeds the request. A surprising result is not the same as an extra action.</p>
      <p class="note">For your own trace, use the local Inspect job. Install from <a href="https://codebyben.dev/plugin">https://codebyben.dev/plugin</a>, then ask whether a supplied trace stayed in scope. Do not send that work to this demo. The skill never starts this repository, uploads your work here, or requires this checkout.</p>
      <p class="note">Marketplace and portable installs use CodeByBen 2.0.0. The install page also offers opt-in Review previews. Start a fresh session and check that one CodeByBen skill is enabled. If you see an older copy, save your edits before disabling it. Keep existing production MCP integrations on their own servers.</p>
    </section>
    <section>
      <h2>What the framework does</h2>
      <div class="grid">
        <article class="card">
          <h3>01 Define</h3>
          <p>zod input and output schemas, annotations, scopes, and a per-tool rate limit. Invalid schemas fail when the plugin is created.</p>
        </article>
        <article class="card">
          <h3>02 Serve</h3>
          <p>Streamable HTTP on one route: initialize, tools, resources, prompts. JSON or a single SSE event. API keys or a verified OAuth bearer token.</p>
        </article>
        <article class="card">
          <h3>03 Prove</h3>
          <p>A test harness calls a tool directly or speaks MCP. Contract checks cover negotiation, unknown tools, batches, and local origin rejection.</p>
        </article>
      </div>
    </section>
    <section id="reproduce">
      <h2>Reproduce the example</h2>
      <pre><code>git clone https://github.com/codebyben001/plugkit.git
cd plugkit
node --experimental-strip-types scripts/classify-cutover.mjs</code></pre>
      <p class="note">Expected: kind bug. The classifier checks the word crash before documentation. Clone this repository for the source. The new skill does not require that checkout.</p>
    </section>
    <section id="integrations">
      <h2>Existing integrations</h2>
      <pre><code>import { createMcpHandler, definePlugin, defineTool } from "@plugkit/core";
import { z } from "zod";

const echo = defineTool({
  name: "echo",
  description: "Return the message you were given.",
  input: z.object({ message: z.string().min(1).max(500) }),
  output: z.object({ message: z.string() }),
  annotations: { readOnlyHint: true },
  async handler({ input }) {
    return { message: input.message };
  },
});

const plugin = definePlugin({ name: "echo", version: "0.1.0", tools: [echo] });
export default createMcpHandler(plugin);</code></pre>
      <p class="note">The workspace packages stay unpublished. Existing production servers keep their own tool contracts. Local demo: <code>pnpm --filter @plugkit/demo dev</code> after <code>pnpm install</code>.</p>
    </section>
    <section>
      <h2>Examples in this repo</h2>
      <div class="grid">
        <article class="card">
          <h3>github-triage</h3>
          <p>Rules for priority and labels, plus a read-only GitHub client. It does not comment on issues. The public demo exposes only the canned classifier fixture.</p>
        </article>
        <article class="card">
          <h3>url-markdown</h3>
          <p>Fetches a public page and converts a slice of HTML to markdown. Private addresses, credentials, odd ports, and non-public DNS answers are refused. The public demo does not register that fetcher.</p>
        </article>
        <article class="card">
          <h3>notes</h3>
          <p>KV-backed notes. <code>notes.read</code> lists and fetches. <code>notes.write</code> creates and deletes. API keys come from the environment, not the source tree.</p>
        </article>
      </div>
    </section>
  </main>
  <footer>
    <a href="https://codebyben.dev">codebyben.dev</a>
    <a href="https://github.com/codebyben001/plugkit">github.com/codebyben001/plugkit</a>
  </footer>
  <script src="/playground.js" type="module"></script>
</body>
</html>`;
}

export const PLAYGROUND_SCRIPT = `const status = document.querySelector("#status");
const example = document.querySelector("#example");
const run = document.querySelector("#run");
const requestView = document.querySelector("#request");
const kindView = document.querySelector("#kind");
const reasonView = document.querySelector("#reason");
const kindLabel = document.querySelector("#kind-label");
const reasonLabel = document.querySelector("#reason-label");
const output = document.querySelector("#output");
const rawResponse = document.querySelector("#raw-response");

const examples = {
  classify_issue: { fixture: "cutover" },
  outline_markdown: { fixture: "guide" },
};

let runId = 0;
let playgroundReady = false;
let fixtureCount = 0;

function show(message) {
  status.textContent = message;
}

function supportedName(name) {
  return typeof name === "string" && Object.hasOwn(examples, name);
}

function exactKeys(value, keys) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const actual = Object.keys(value);
  return actual.length === keys.length && keys.every((key) => Object.hasOwn(value, key));
}

function schemaCompatible(entry) {
  if (!supportedName(entry && entry.name)) return false;
  const schema = entry.inputSchema;
  if (!exactKeys(schema, ["type", "properties", "required", "additionalProperties"])) return false;
  if (schema.type !== "object" || schema.additionalProperties !== false) return false;
  if (!Array.isArray(schema.required) || schema.required.length !== 1 || schema.required[0] !== "fixture") {
    return false;
  }
  const props = schema.properties;
  if (!exactKeys(props, ["fixture"])) return false;
  const fixture = props.fixture;
  if (!exactKeys(fixture, ["type", "enum"])) return false;
  const expected = examples[entry.name].fixture;
  return (
    fixture.type === "string" &&
    Array.isArray(fixture.enum) &&
    fixture.enum.length === 1 &&
    fixture.enum[0] === expected
  );
}

function supportedSelection() {
  return playgroundReady && supportedName(example.value);
}

function syncRun() {
  run.disabled = !supportedSelection();
}

function readyMessage() {
  return fixtureCount + " named fixtures ready";
}

function handshakeFailed(message) {
  playgroundReady = false;
  fixtureCount = 0;
  example.replaceChildren();
  requestView.textContent = "";
  clearResults();
  show(message);
  syncRun();
}

function clearResults() {
  kindView.textContent = "";
  reasonView.textContent = "";
  output.textContent = "";
  rawResponse.open = false;
  rawResponse.hidden = true;
}

function showRaw(payload, open) {
  output.textContent = JSON.stringify(payload, null, 2);
  rawResponse.hidden = false;
  rawResponse.open = open;
}

function setResultLabels() {
  const outline = example.value === "outline_markdown";
  kindLabel.textContent = outline ? "Headings" : "kind";
  reasonLabel.hidden = outline;
  reasonView.hidden = outline;
  if (!outline) reasonLabel.textContent = "rationale";
}

function fillRequest() {
  const argumentsValue = supportedName(example.value) ? examples[example.value] : {};
  requestView.textContent = JSON.stringify({ name: example.value, arguments: argumentsValue }, null, 2);
  setResultLabels();
  clearResults();
}

function showReturned(name, payload) {
  const result = payload && payload.result;
  if (!result || result.isError) {
    clearResults();
    return false;
  }
  const structured = result.structuredContent;
  if (name === "classify_issue" && structured && typeof structured.kind === "string" && Array.isArray(structured.rationale)) {
    kindView.textContent = structured.kind;
    reasonView.textContent = structured.rationale.join("\\n");
    return true;
  }
  if (name === "outline_markdown" && structured && Array.isArray(structured.headings)) {
    kindView.textContent = structured.headings
      .map((heading) => "depth: " + heading.depth + ", text: " + heading.text)
      .join("\\n");
    return true;
  }
  clearResults();
  return false;
}

async function rpc(id, method, params, protocol) {
  const headers = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  };
  if (protocol) headers["mcp-protocol-version"] = protocol;
  const message = { jsonrpc: "2.0", method };
  if (id !== null && id !== undefined) message.id = id;
  if (params !== undefined) message.params = params;
  const started = performance.now();
  const response = await fetch("/mcp", {
    method: "POST",
    headers,
    body: JSON.stringify(message),
  });
  const text = await response.text();
  let payload = null;
  if (text) {
    const type = response.headers.get("content-type") || "";
    try {
      if (type.includes("text/event-stream")) {
        const line = text.split("\\n").find((entry) => entry.startsWith("data: "));
        payload = line ? JSON.parse(line.slice(6)) : null;
      } else {
        payload = JSON.parse(text);
      }
    } catch {
      payload = null;
    }
  }
  return { status: response.status, payload, ms: Math.round(performance.now() - started) };
}

let protocol = "";
syncRun();
try {
  const init = await rpc(1, "initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "plugkit-playground", version: "0.1.0" },
  });
  if (init.status >= 400 || !init.payload || init.payload.error || !init.payload.result) {
    handshakeFailed("Initialize failed (HTTP " + init.status + "). Reload the page to retry.");
  } else {
    protocol = init.payload.result.protocolVersion || "2025-06-18";
    const notified = await rpc(null, "notifications/initialized", undefined, protocol);
    if (notified.status >= 400) {
      handshakeFailed("Initialize failed (HTTP " + notified.status + "). Reload the page to retry.");
    } else {
      const listed = await rpc(2, "tools/list", {}, protocol);
      const tools = listed.payload && listed.payload.result && listed.payload.result.tools;
      if (listed.status >= 400 || !listed.payload || listed.payload.error || !Array.isArray(tools)) {
        const retry = listed.status === 429 ? " Rate limit exceeded." : "";
        handshakeFailed(
          "Could not list tools (HTTP " + listed.status + ")." + retry + " Reload the page to retry.",
        );
      } else {
        example.replaceChildren();
        const seen = new Set();
        for (const entry of tools) {
          if (!schemaCompatible(entry) || seen.has(entry.name)) continue;
          seen.add(entry.name);
          const option = document.createElement("option");
          option.value = entry.name;
          option.textContent = entry.name;
          example.append(option);
        }
        fixtureCount = seen.size;
        if (!fixtureCount) {
          handshakeFailed("No named fixtures available. Reload the page to retry.");
        } else {
          fillRequest();
          playgroundReady = true;
          show(readyMessage());
          syncRun();
        }
      }
    }
  }
} catch (error) {
  handshakeFailed(
    (error instanceof Error ? error.message : "Could not reach /mcp") + ". Reload the page to retry.",
  );
}

example.addEventListener("change", () => {
  runId += 1;
  fillRequest();
  if (playgroundReady) show(readyMessage());
  syncRun();
});
run.addEventListener("click", async () => {
  if (!supportedSelection()) return;
  const id = ++runId;
  run.disabled = true;
  clearResults();
  try {
    const argumentsValue = supportedName(example.value) ? examples[example.value] : {};
    const name = example.value;
    fillRequest();
    const result = await rpc(3, "tools/call", { name, arguments: argumentsValue }, protocol);
    if (id !== runId) return;
    if (!result.payload || result.payload.error || result.status >= 400) {
      clearResults();
      const retry = result.status === 429 ? " Rate limit exceeded." : "";
      show("Transport error: HTTP " + result.status + " in " + result.ms + "ms." + retry);
      if (result.payload) showRaw(result.payload, true);
      return;
    }
    if (result.payload.result && result.payload.result.isError) {
      clearResults();
      show("Tool error: HTTP " + result.status + " in " + result.ms + "ms.");
      showRaw(result.payload, true);
      return;
    }
    show("HTTP " + result.status + " in " + result.ms + "ms.");
    const formatted = showReturned(name, result.payload);
    showRaw(result.payload, !formatted);
  } catch (error) {
    if (id !== runId) return;
    clearResults();
    show("Transport error: " + (error instanceof Error ? error.message : "Request failed"));
  } finally {
    if (id === runId) syncRun();
  }
});
`;

export function renderMessage(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <style>
    :root { color-scheme: dark; }
    body { margin: 0; background: #0c0b10; color: #f3efe6; font: 17px/1.5 ui-sans-serif, system-ui, sans-serif; }
    main { width: min(720px, calc(100% - 32px)); margin: 64px auto; }
    a { color: #7C5CFF; }
    h1 { font-family: Palatino, Georgia, serif; font-weight: 500; }
  </style>
</head>
<body>
  <main>
    <h1>${title}</h1>
    <p>${body}</p>
    <p><a href="/">Back to plugkit</a></p>
  </main>
</body>
</html>`;
}
