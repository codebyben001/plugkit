import { expect, test, type Page, type Route } from "@playwright/test";

let clientSeq = 0;

test.beforeEach(async ({ page }, info) => {
  clientSeq += 1;
  const octet = ((info.workerIndex + 1) * 50 + clientSeq + info.retry) % 250 || 1;
  await page.setExtraHTTPHeaders({ "cf-connecting-ip": `198.51.100.${octet}` });
});

async function waitReady(page: Page) {
  await page.goto("/");
  await expect(page.locator("#status")).toHaveText("2 named fixtures ready");
  await expect(page.locator("#run")).toBeEnabled();
}

function mcpMethod(route: Route): string | undefined {
  return route.request().postDataJSON()?.method;
}

const classifySchema = {
  type: "object",
  required: ["fixture"],
  additionalProperties: false,
  properties: { fixture: { type: "string", enum: ["cutover"] } },
};

const outlineSchema = {
  type: "object",
  required: ["fixture"],
  additionalProperties: false,
  properties: { fixture: { type: "string", enum: ["guide"] } },
};

async function installCallTracker(page: Page) {
  await page.addInitScript(() => {
    const state = { started: 0, consumed: 0 };
    (window as Window & { __plugkitCalls?: typeof state }).__plugkitCalls = state;
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url =
        typeof input === "string" ? input : input instanceof Request ? input.url : String(input);
      const body = typeof init?.body === "string" ? init.body : "";
      let tracked = false;
      try {
        tracked = url.includes("/mcp") && JSON.parse(body).method === "tools/call";
      } catch {
        tracked = false;
      }
      if (tracked) state.started += 1;
      const markConsumed = () =>
        new Promise<void>((resolve) => {
          setTimeout(() => {
            if (tracked) state.consumed += 1;
            resolve();
          }, 0);
        });
      try {
        const response = await originalFetch(input, init);
        if (!tracked) return response;
        const originalText = response.text.bind(response);
        response.text = async () => {
          try {
            return await originalText();
          } finally {
            await markConsumed();
          }
        };
        return response;
      } catch (error) {
        if (tracked) await markConsumed();
        throw error;
      }
    };
  });
}

async function consumedCalls(page: Page): Promise<number> {
  return page.evaluate(() => {
    const state = (window as Window & { __plugkitCalls?: { consumed: number } }).__plugkitCalls;
    return state ? state.consumed : 0;
  });
}

async function stubToolsList(page: Page, tools: unknown[]) {
  await page.route("**/mcp", async (route) => {
    if (mcpMethod(route) === "tools/list") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ jsonrpc: "2.0", id: 2, result: { tools } }),
      });
      return;
    }
    await route.continue();
  });
}

test("hero copy names CodeByBen 2.0.0 and the install link", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#status")).toHaveText("2 named fixtures ready");
  await expect(page.locator(".lede")).toContainText(
    "Marketplace and portable installs use CodeByBen 2.0.0.",
  );
  await expect(page.locator(".lede")).toContainText(
    "The install page also offers opt-in Review previews.",
  );
  await expect(page.locator("#inspect")).toContainText(
    "Marketplace and portable installs use CodeByBen 2.0.0.",
  );
  await expect(page.locator("#inspect")).toContainText(
    "The install page also offers opt-in Review previews.",
  );
  await expect(page.locator("main")).not.toContainText("New installs use CodeByBen 2.0.0");
  await expect(page.locator(".lede")).not.toContainText(
    "This page does not claim v2 is already live",
  );
  await expect(page.locator(".actions a.button")).toHaveText("Install CodeByBen");
  await expect(page.locator(".actions a.button")).toHaveAttribute(
    "href",
    "https://codebyben.dev/plugin",
  );
});

test("initialize 503 keeps Run disabled and asks for a retry", async ({ page }) => {
  await page.route("**/mcp", async (route) => {
    if (mcpMethod(route) === "initialize") {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "unavailable" }),
      });
      return;
    }
    await route.continue();
  });
  await page.goto("/");
  await expect(page.locator("#status")).toHaveText(
    "Initialize failed (HTTP 503). Reload the page to retry.",
  );
  await expect(page.locator("#run")).toBeDisabled();
  await expect(page.locator("#example option")).toHaveCount(0);
  await expect(page.locator("#status")).not.toContainText("ready");
});

test("tools/list 429 keeps Run disabled and asks for a retry", async ({ page }) => {
  await page.route("**/mcp", async (route) => {
    if (mcpMethod(route) === "tools/list") {
      await route.fulfill({
        status: 429,
        contentType: "application/json",
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32029, message: "Rate limit exceeded" },
        }),
      });
      return;
    }
    await route.continue();
  });
  await page.goto("/");
  await expect(page.locator("#status")).toHaveText(
    "Could not list tools (HTTP 429). Rate limit exceeded. Reload the page to retry.",
  );
  await expect(page.locator("#run")).toBeDisabled();
  await expect(page.locator("#example option")).toHaveCount(0);
});

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
]) {
  test(`raw response is optional and resets for each fixture at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await waitReady(page);
    const disclosure = page.locator("#raw-response");
    const summary = page.getByText("Raw MCP response", { exact: true });
    const output = page.locator("#output");
    await expect(disclosure).toBeHidden();

    for (const fixture of ["classify_issue", "outline_markdown"]) {
      await page.selectOption("#example", fixture);
      await expect(disclosure).toBeHidden();
      await expect(output).toHaveText("");
      const responsePromise = page.waitForResponse(
        (response) =>
          response.url().endsWith("/mcp") &&
          response.request().postDataJSON()?.method === "tools/call",
      );
      await page.locator("#run").click();
      const response = await responsePromise;
      const payload = await response.json();
      await expect(page.locator("#kind")).not.toHaveText("");
      await expect(disclosure).toBeVisible();
      await expect(output).toBeHidden();
      await expect(summary).toBeVisible();

      await summary.focus();
      await summary.press("Enter");
      await expect(output).toBeVisible();
      expect(await output.textContent()).toBe(JSON.stringify(payload, null, 2));
      await summary.press("Space");
      await expect(output).toBeHidden();
      await summary.click();
      await expect(output).toBeVisible();
    }

    await page.locator("#run").click();
    await expect(page.locator("#status")).toContainText("HTTP 200");
    await expect(disclosure).toBeVisible();
    await expect(output).toBeHidden();
  });
}

test("unformatted response remains readable without opening a disclosure", async ({ page }) => {
  await waitReady(page);
  await page.route("**/mcp", async (route) => {
    if (mcpMethod(route) === "tools/call") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 3,
          result: { content: [{ type: "text", text: "Unformatted fixture result" }] },
        }),
      });
      return;
    }
    await route.continue();
  });
  await page.locator("#run").click();
  await expect(page.locator("#output")).toBeVisible();
  await expect(page.locator("#output")).toContainText("Unformatted fixture result");
});

test("tool isError is labelled separately from transport errors", async ({ page }) => {
  await waitReady(page);
  await page.route("**/mcp", async (route) => {
    if (mcpMethod(route) === "tools/call") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 3,
          result: { isError: true, content: [{ type: "text", text: "fixture rejected" }] },
        }),
      });
      return;
    }
    await route.continue();
  });
  await page.locator("#run").click();
  await expect(page.locator("#status")).toContainText("Tool error: HTTP 200");
  await expect(page.locator("#status")).not.toContainText("Transport error");
  await expect(page.locator("#output")).toBeVisible();
  await expect(page.locator("#output")).toContainText("fixture rejected");
  await expect(page.locator("#run")).toBeEnabled();
});

test("transport 429 is labelled separately from tool errors", async ({ page }) => {
  await waitReady(page);
  await page.route("**/mcp", async (route) => {
    if (mcpMethod(route) === "tools/call") {
      await route.fulfill({
        status: 429,
        contentType: "application/json",
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 3,
          error: { code: -32029, message: "Rate limit exceeded" },
        }),
      });
      return;
    }
    await route.continue();
  });
  await page.locator("#run").click();
  await expect(page.locator("#status")).toContainText("Transport error: HTTP 429");
  await expect(page.locator("#status")).toContainText("Rate limit exceeded");
  await expect(page.locator("#status")).not.toContainText("Tool error");
  await expect(page.locator("#output")).toBeVisible();
  await expect(page.locator("#output")).toContainText("Rate limit exceeded");
  await expect(page.locator("#run")).toBeEnabled();
});

for (const outcome of ["success", "429", "network"] as const) {
  test(`mid-flight fixture change keeps Run usable after a delayed ${outcome}`, async ({
    page,
  }) => {
    await installCallTracker(page);
    await waitReady(page);
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    let calls = 0;
    await page.route("**/mcp", async (route) => {
      if (mcpMethod(route) !== "tools/call") {
        await route.continue();
        return;
      }
      calls += 1;
      if (calls === 1) {
        await held;
        if (outcome === "429") {
          await route.fulfill({
            status: 429,
            contentType: "application/json",
            body: JSON.stringify({
              jsonrpc: "2.0",
              id: 3,
              error: { code: -32029, message: "Rate limit exceeded" },
            }),
          });
          return;
        }
        if (outcome === "network") {
          await route.abort("failed");
          return;
        }
      }
      await route.continue();
    });

    await page.locator("#run").click();
    await expect(page.locator("#run")).toBeDisabled();
    await page.selectOption("#example", "outline_markdown");
    await expect(page.locator("#run")).toBeEnabled();
    await expect(page.locator("#status")).toHaveText("2 named fixtures ready");
    await expect(page.locator("#request")).toContainText("outline_markdown");
    await expect(page.locator("#request")).toContainText("guide");
    await expect(page.locator("#kind-label")).toHaveText("Headings");

    await page.locator("#run").click();
    await expect(page.locator("#status")).toContainText("HTTP 200");
    await expect(page.locator("#kind")).toContainText("plugkit public demo");
    await expect(page.locator("#run")).toBeEnabled();
    await expect.poll(() => consumedCalls(page)).toBe(1);
    const currentRaw = await page.locator("#output").textContent();
    await expect(page.locator("#output")).toBeHidden();

    release();
    await expect.poll(() => consumedCalls(page)).toBe(2);
    expect(await page.locator("#output").textContent()).toBe(currentRaw);
    await expect(page.locator("#output")).toBeHidden();
    await expect(page.locator("#kind")).toContainText("plugkit public demo");
    await expect(page.locator("#status")).toContainText("HTTP 200");
    await expect(page.locator("#status")).not.toContainText("Transport error");
    await expect(page.locator("#request")).toContainText("outline_markdown");
    await expect(page.locator("#request")).toContainText("guide");
    await expect(page.locator("#kind-label")).toHaveText("Headings");
    await expect(page.locator("#reason-label")).toBeHidden();
    await expect(page.locator("#reason")).toBeHidden();
    await expect(page.locator("#run")).toBeEnabled();
  });
}

test("inherited tool names are rejected and keep Run disabled", async ({ page }) => {
  await stubToolsList(page, [
    { name: "constructor", inputSchema: classifySchema },
    { name: "toString", inputSchema: classifySchema },
    { name: "__proto__", inputSchema: classifySchema },
    { name: 12, inputSchema: classifySchema },
  ]);
  await page.goto("/");
  await expect(page.locator("#status")).toHaveText(
    "No named fixtures available. Reload the page to retry.",
  );
  await expect(page.locator("#run")).toBeDisabled();
  await expect(page.locator("#example option")).toHaveCount(0);
});

test("duplicate listed fixtures collapse to a unique set", async ({ page }) => {
  await stubToolsList(page, [
    { name: "classify_issue", inputSchema: classifySchema },
    { name: "classify_issue", inputSchema: classifySchema },
    { name: "outline_markdown", inputSchema: outlineSchema },
    { name: "outline_markdown", inputSchema: outlineSchema },
  ]);
  await page.goto("/");
  await expect(page.locator("#status")).toHaveText("2 named fixtures ready");
  await expect(page.locator("#example option")).toHaveCount(2);
  await expect(page.locator("#run")).toBeEnabled();
});

test("incompatible fixture schema keeps Run disabled", async ({ page }) => {
  await stubToolsList(page, [
    {
      name: "classify_issue",
      inputSchema: {
        type: "object",
        required: ["fixture"],
        additionalProperties: false,
        properties: { fixture: { type: "string", enum: ["other"] } },
      },
    },
    {
      name: "outline_markdown",
      inputSchema: {
        type: "object",
        required: ["markdown"],
        additionalProperties: true,
        properties: { markdown: { type: "string" } },
      },
    },
  ]);
  await page.goto("/");
  await expect(page.locator("#status")).toHaveText(
    "No named fixtures available. Reload the page to retry.",
  );
  await expect(page.locator("#run")).toBeDisabled();
  await expect(page.locator("#example option")).toHaveCount(0);
});

test("number fixture type keeps Run disabled", async ({ page }) => {
  await stubToolsList(page, [
    {
      name: "classify_issue",
      inputSchema: {
        type: "object",
        required: ["fixture"],
        additionalProperties: false,
        properties: { fixture: { type: "number", enum: ["cutover"] } },
      },
    },
    {
      name: "outline_markdown",
      inputSchema: {
        type: "object",
        required: ["fixture"],
        additionalProperties: false,
        properties: { fixture: { type: "number", enum: ["guide"] } },
      },
    },
  ]);
  await page.goto("/");
  await expect(page.locator("#status")).toHaveText(
    "No named fixtures available. Reload the page to retry.",
  );
  await expect(page.locator("#run")).toBeDisabled();
  await expect(page.locator("#example option")).toHaveCount(0);
});

test("extra schema field keeps Run disabled", async ({ page }) => {
  await stubToolsList(page, [
    {
      name: "classify_issue",
      inputSchema: {
        type: "object",
        required: ["fixture"],
        additionalProperties: false,
        properties: { fixture: { type: "string", enum: ["cutover"] } },
        description: "extra",
      },
    },
    {
      name: "outline_markdown",
      inputSchema: {
        type: "object",
        required: ["fixture"],
        additionalProperties: false,
        properties: {
          fixture: { type: "string", enum: ["guide"], minLength: 1 },
        },
      },
    },
  ]);
  await page.goto("/");
  await expect(page.locator("#status")).toHaveText(
    "No named fixtures available. Reload the page to retry.",
  );
  await expect(page.locator("#run")).toBeDisabled();
  await expect(page.locator("#example option")).toHaveCount(0);
});

test("contradictory not constraint keeps Run disabled", async ({ page }) => {
  await stubToolsList(page, [
    {
      name: "classify_issue",
      inputSchema: {
        type: "object",
        required: ["fixture"],
        additionalProperties: false,
        properties: { fixture: { type: "string", enum: ["cutover"] } },
        not: { required: ["fixture"] },
      },
    },
    {
      name: "outline_markdown",
      inputSchema: {
        type: "object",
        required: ["fixture"],
        additionalProperties: false,
        properties: { fixture: { type: "string", enum: ["guide"] } },
        not: {},
      },
    },
  ]);
  await page.goto("/");
  await expect(page.locator("#status")).toHaveText(
    "No named fixtures available. Reload the page to retry.",
  );
  await expect(page.locator("#run")).toBeDisabled();
  await expect(page.locator("#example option")).toHaveCount(0);
});

test("non-JSON transport errors keep the HTTP status", async ({ page }) => {
  await waitReady(page);
  await page.route("**/mcp", async (route) => {
    if (mcpMethod(route) === "tools/call") {
      await route.fulfill({
        status: 503,
        contentType: "text/plain",
        body: "upstream unavailable",
      });
      return;
    }
    await route.continue();
  });
  await page.locator("#run").click();
  await expect(page.locator("#status")).toContainText("Transport error: HTTP 503");
  await expect(page.locator("#raw-response")).toBeHidden();
  await expect(page.locator("#output")).toHaveText("");
  await expect(page.locator("#run")).toBeEnabled();
});
