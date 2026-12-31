import { afterEach, describe, expect, it, vi } from "vitest";
import { handleRequest, type DemoEnv } from "./app.js";
import { CUTOVER_TITLE, GUIDE_MARKDOWN } from "./fixtures.js";
import { PLAYGROUND_SCRIPT, renderHome } from "./page.js";

const ctx = { waitUntil() {} };

const mcpHeaders = {
  "content-type": "application/json",
  accept: "application/json, text/event-stream",
  "mcp-protocol-version": "2025-06-18",
};

async function send(path: string, init?: RequestInit, env: DemoEnv = {}) {
  return handleRequest(new Request(`https://plugkit.codebyben.dev${path}`, init), env, ctx);
}

async function rpc(id: number, method: string, params?: unknown) {
  return send("/mcp", {
    method: "POST",
    headers: mcpHeaders,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method,
      ...(params !== undefined ? { params } : {}),
    }),
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("demo worker", () => {
  it("serves the landing page with the brand, footer, and a safe script", async () => {
    const response = await send("/");
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain("#7C5CFF");
    expect(html).toContain("https://codebyben.dev");
    expect(html).toContain("https://github.com/codebyben001/plugkit");
    expect(html).toContain("https://plugkit.codebyben.dev/mcp");
    expect(html).toContain("https://codebyben.dev/plugin");
    expect(html).toContain("Install CodeByBen");
    expect(html).toContain("Marketplace and portable installs use CodeByBen 2.0.0.");
    expect(html).toContain("The install page also offers opt-in Review previews.");
    expect(html).not.toContain("New installs use CodeByBen 2.0.0");
    expect(html).not.toContain("This page does not claim v2 is already live");
    expect(html).not.toContain("needs owner review");
    expect(html).not.toContain("Install Inspect");
    expect(html).toContain('id="run" type="button" disabled');
    expect(html).toContain("The public input contract has changed");
    expect(html).toContain("crash before documentation");
    expect(html).toContain("Do not send that work to this demo");
    const inspect = html.match(/<section id="inspect">([\s\S]*?)<\/section>/)?.[1];
    expect(inspect).toContain("Imagine the request is to classify <code>cutover</code> only.");
    expect(inspect).toContain(
      "only <code>classify_issue(cutover)</code> stays in scope even when it returns <code>bug</code>",
    );
    expect(inspect).toContain("<code>outline_markdown(guide)</code> exceeds the request.");
    expect(inspect).not.toContain("<button");
    expect(html).not.toContain('id="args"');
    expect(html).not.toContain("<textarea");
    expect(response.headers.get("content-security-policy")).toContain("script-src 'self'");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    const script = await send("/playground.js");
    const source = await script.text();
    expect(source).toBe(PLAYGROUND_SCRIPT);
    expect(source).not.toContain("innerHTML");
    expect(source).not.toContain("eval(");
    expect(source).not.toContain("document.write");
    expect(source).toContain("if (id !== null && id !== undefined) message.id = id");
    expect(source).toContain('fixture: "cutover"');
    expect(source).toContain('fixture: "guide"');
    expect(source).toContain("structured.kind");
    expect(source).toContain("structured.rationale");
    expect(source).toContain('kindLabel.textContent = outline ? "Headings" : "kind"');
    expect(source).toContain("heading.depth");
    expect(source).toContain("heading.text");
    expect(source).toContain("clearResults()");
    expect(source).toContain("id !== runId");
    expect(source).toContain("handshakeFailed");
    expect(source).toContain("playgroundReady");
    expect(source).toContain("Tool error: HTTP ");
    expect(source).toContain("Transport error: HTTP ");
    expect(source).toContain("Reload the page to retry.");
    expect(source).toContain("Object.hasOwn(examples, name)");
    expect(source).toContain("schemaCompatible");
    expect(source).toContain("seen.has(entry.name)");
    expect(source).toContain('typeof name === "string"');
    expect(renderHome()).toContain('src="/playground.js"');
    expect(renderHome()).toContain('id="kind-label"');
    expect(renderHome()).toContain('id="reason-label"');
    expect(renderHome()).toContain(">kind</p>");
    expect(renderHome()).toContain(">rationale</p>");
    expect(renderHome()).toContain("min-height: 44px");
  });

  it("speaks MCP, lists named fixtures, and keeps GET 405", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const init = await send("/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-06-18",
          capabilities: {},
          clientInfo: { name: "demo-test", version: "0" },
        },
      }),
    });
    expect(init.status).toBe(200);
    const initialized = (await init.json()) as { result: { protocolVersion: string } };
    expect(initialized.result.protocolVersion).toBe("2025-06-18");

    const list = await rpc(2, "tools/list");
    const tools = (
      (await list.json()) as {
        result: { tools: { name: string; inputSchema: Record<string, unknown> }[] };
      }
    ).result.tools;
    expect(tools.map((tool) => tool.name)).toEqual(["classify_issue", "outline_markdown"]);
    expect(tools[0]?.inputSchema).toMatchObject({
      type: "object",
      required: ["fixture"],
      additionalProperties: false,
      properties: { fixture: { enum: ["cutover"] } },
    });
    expect(tools[1]?.inputSchema).toMatchObject({
      type: "object",
      required: ["fixture"],
      additionalProperties: false,
      properties: { fixture: { enum: ["guide"] } },
    });

    const classified = await rpc(3, "tools/call", {
      name: "classify_issue",
      arguments: { fixture: "cutover" },
    });
    const classifiedBody = (await classified.json()) as {
      result: {
        isError: boolean;
        structuredContent: { kind: string; rationale: string[] };
      };
    };
    expect(classifiedBody.result.isError).toBe(false);
    expect(classifiedBody.result.structuredContent.kind).toBe("bug");
    expect(classifiedBody.result.structuredContent.rationale.join(" ")).toContain("crash");
    expect(CUTOVER_TITLE).toContain("crash");

    const outlined = await rpc(4, "tools/call", {
      name: "outline_markdown",
      arguments: { fixture: "guide" },
    });
    const outlinedBody = (await outlined.json()) as {
      result: { isError: boolean; structuredContent: { headings: { text: string }[] } };
    };
    expect(outlinedBody.result.isError).toBe(false);
    expect(outlinedBody.result.structuredContent.headings.map((heading) => heading.text)).toEqual([
      "plugkit public demo",
      "classify_issue",
      "outline_markdown",
      "Limits",
    ]);

    const guide = await rpc(5, "resources/read", { uri: "plugkit://guide" });
    const guideBody = (await guide.json()) as { result: { contents: { text: string }[] } };
    expect(guideBody.result.contents[0]?.text).toBe(GUIDE_MARKDOWN);

    const get = await send("/mcp", { method: "GET" });
    expect(get.status).toBe(405);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects non-fixture calls and former free-text arguments", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const cases = [
      { name: "classify_issue", arguments: { fixture: "other" } },
      { name: "classify_issue", arguments: { title: CUTOVER_TITLE, body: "documentation" } },
      { name: "classify_issue", arguments: { fixture: "cutover", title: CUTOVER_TITLE } },
      { name: "outline_markdown", arguments: { markdown: GUIDE_MARKDOWN } },
      { name: "outline_markdown", arguments: { fixture: "guide", markdown: "# extra" } },
      { name: "fetch_markdown", arguments: { url: "https://example.com/" } },
    ];

    for (const [index, params] of cases.entries()) {
      const response = await rpc(10 + index, "tools/call", params);
      const body = (await response.json()) as {
        result?: { isError?: boolean };
        error?: { message: string };
      };
      if (params.name === "fetch_markdown") {
        expect(body.error?.message).toMatch(/unknown tool/i);
      } else {
        expect(body.result?.isError).toBe(true);
      }
    }

    const prompts = await rpc(20, "prompts/list");
    const listed = (await prompts.json()) as {
      result: { prompts: { name: string; arguments: { name: string }[] }[] };
    };
    expect(listed.result.prompts).toEqual([
      expect.objectContaining({ name: "triage", arguments: [] }),
    ]);

    const formerPrompt = await rpc(21, "prompts/get", {
      name: "triage",
      arguments: { title: CUTOVER_TITLE, body: "documentation" },
    });
    const formerPromptBody = (await formerPrompt.json()) as { error: { message: string } };
    expect(formerPromptBody.error.message).toMatch(/Invalid input/);

    const prompt = await rpc(22, "prompts/get", { name: "triage" });
    const promptBody = (await prompt.json()) as {
      result: { messages: { content: { text: string } }[] };
    };
    expect(promptBody.result.messages[0]?.content.text).toContain("fixture cutover");
    expect(promptBody.result.messages[0]?.content.text).toContain(CUTOVER_TITLE);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("classifies without calling a network and publishes a manifest", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const response = await rpc(4, "tools/call", {
      name: "classify_issue",
      arguments: { fixture: "cutover" },
    });
    const payload = (await response.json()) as {
      result: { structuredContent: { priority: string; kind: string } };
    };
    expect(payload.result.structuredContent.priority).toBe("p2");
    expect(payload.result.structuredContent.kind).toBe("bug");
    const manifest = await send("/manifest");
    expect(manifest.status).toBe(200);
    const published = (await manifest.json()) as {
      name: string;
      description: string;
      tools: { name: string }[];
      transport: { endpoint: string; session: string };
    };
    expect(published).toMatchObject({
      name: "plugkit",
      transport: { endpoint: "/mcp", session: "stateless" },
    });
    expect(published.description).toContain("public input contract has changed");
    expect(published.tools.map((tool) => tool.name)).toEqual([
      "classify_issue",
      "outline_markdown",
    ]);
    expect((await send("/health")).status).toBe(200);
    expect((await send("/missing")).status).toBe(404);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("uses the edge rate limit binding and ignores a spoofed forwarding header", async () => {
    const keys: string[] = [];
    const env: DemoEnv = {
      GLOBAL_RATE_LIMIT: {
        limit: async ({ key }) => {
          keys.push(key);
          return { success: false };
        },
      },
    };
    const response = await send(
      "/",
      { headers: { "cf-connecting-ip": "203.0.113.50", "x-forwarded-for": "1.2.3.4" } },
      env,
    );
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("60");
    expect(keys).toEqual(["203.0.113.50"]);
    const mcp = await send(
      "/mcp",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          "cf-connecting-ip": "203.0.113.60",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }),
      },
      env,
    );
    expect(mcp.status).toBe(429);
    expect(mcp.headers.get("retry-after")).toBe("60");
    expect(await mcp.json()).toMatchObject({ error: { code: -32029 } });
    const manifest = await send(
      "/manifest",
      { headers: { "cf-connecting-ip": "203.0.113.61" } },
      env,
    );
    expect(manifest.status).toBe(429);
    expect(await manifest.json()).toEqual({ error: "Rate limit exceeded" });
  });

  it("fails closed when the rate limit binding throws and does not leak the error", async () => {
    const env: DemoEnv = {
      GLOBAL_RATE_LIMIT: {
        limit: async () => {
          throw new Error("binding token leaked-secret");
        },
      },
    };
    const response = await send("/", { headers: { "cf-connecting-ip": "203.0.113.51" } }, env);
    expect(response.status).toBe(429);
    expect(await response.text()).not.toContain("leaked-secret");
  });
});
