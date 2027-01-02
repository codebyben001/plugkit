import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createServer } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { runCreate } from "./create.js";
import { packageName } from "./templates.js";
import { startInspector } from "./inspect.js";
import { INSPECTOR_SCRIPT } from "./inspector-page.js";

const directories: string[] = [];

afterEach(async () => {
  await Promise.all(directories.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("create-plugkit", () => {
  it("writes a plugin and refuses to overwrite it", async () => {
    const parent = await mkdtemp(path.join(tmpdir(), "plugkit-"));
    directories.push(parent);
    const target = path.join(parent, "My Plugin");
    await runCreate([target, "--core", path.resolve("packages/core")]);
    const source = await readFile(path.join(target, "src/index.ts"), "utf8");
    expect(source).toContain('name: "echo"');
    const manifest = JSON.parse(await readFile(path.join(target, "package.json"), "utf8")) as {
      name: string;
      dependencies: Record<string, string>;
    };
    expect(manifest.name).toBe("my-plugin");
    expect(manifest.dependencies["@plugkit/core"]).toMatch(/^file:/);
    await expect(runCreate([target])).rejects.toThrow(/not empty/);
  });

  it("rejects numeric-leading plugin names before creating or modifying a destination", async () => {
    const parent = await mkdtemp(path.join(tmpdir(), "plugkit-"));
    directories.push(parent);
    await expect(
      runCreate([path.join(parent, "missing-parent", "nested"), "--name", "123 Demo"]),
    ).rejects.toThrow(/letter/);
    await expect(runCreate([path.join(parent, "123-demo")])).rejects.toThrow(/letter/);
    expect(await readdir(parent)).toEqual([]);

    const existing = path.join(parent, "empty");
    await mkdir(existing);
    await expect(runCreate([existing, "--name", "000"])).rejects.toThrow(/letter/);
    expect(await readdir(existing)).toEqual([]);
  });

  it("keeps ordinary plugin names and boundaries compatible with the generated SDK identity", () => {
    expect(packageName("My Plugin")).toBe("my-plugin");
    expect(packageName("A")).toBe("a");
    expect(packageName("A".repeat(60))).toBe("a".repeat(50));
    expect(packageName(" already-1 ")).toBe("already-1");
    expect(() => packageName("123-demo")).toThrow(/letter/);
    expect(() => packageName("___")).toThrow(/letter/);
  });

  it("rejects the filesystem root", async () => {
    await expect(runCreate(["/"])).rejects.toThrow(/root/);
  });

  it("rejects malformed or incomplete local --core manifests before creating any target", async () => {
    const parent = await mkdtemp(path.join(tmpdir(), "plugkit-local-"));
    directories.push(parent);
    const core = path.join(parent, "checkout", "core");
    const testing = path.join(parent, "checkout", "testing");
    const output = path.join(parent, "not-created", "plugin");
    const reject = async (corePath: string, pattern: RegExp) => {
      await expect(runCreate([output, "--core", corePath])).rejects.toThrow(pattern);
      await expect(readFile(path.join(output, "package.json"))).rejects.toMatchObject({
        code: "ENOENT",
      });
      expect(await readdir(parent)).not.toContain("not-created");
    };
    await reject("", /--core/);
    await reject(core, /@plugkit\/core/);
    await mkdir(core, { recursive: true });
    const coreManifest = path.join(core, "package.json");
    await writeFile(coreManifest, "{invalid");
    await reject(core, /@plugkit\/core/);
    await writeFile(coreManifest, JSON.stringify({ name: "unrelated" }));
    await reject(core, /@plugkit\/core/);
    await writeFile(coreManifest, JSON.stringify({ name: "@plugkit/core" }));
    await reject(core, /@plugkit\/testing/);
    await mkdir(testing);
    const testingManifest = path.join(testing, "package.json");
    await writeFile(testingManifest, JSON.stringify({ version: "0.1.0" }));
    await reject(core, /@plugkit\/testing/);
    await writeFile(testingManifest, '{"name":"@plugkit/testing"');
    await reject(core, /@plugkit\/testing/);
    const existing = path.join(parent, "existing");
    await mkdir(existing);
    await writeFile(path.join(existing, "sentinel.txt"), "invented sentinel");
    await expect(runCreate([existing, "--core", core])).rejects.toThrow();
    expect(await readdir(existing)).toEqual(["sentinel.txt"]);
    expect(await readFile(path.join(existing, "sentinel.txt"), "utf8")).toBe("invented sentinel");
  });

  it("retains relative local package references for valid explicit --core manifests", async () => {
    const parent = await mkdtemp(path.join(tmpdir(), "plugkit-local-valid-"));
    directories.push(parent);
    const core = path.join(parent, "core");
    const testing = path.join(parent, "testing");
    await mkdir(core);
    await mkdir(testing);
    await writeFile(
      path.join(core, "package.json"),
      JSON.stringify({ name: "@plugkit/core", version: "0.1.0" }),
    );
    await writeFile(
      path.join(testing, "package.json"),
      JSON.stringify({ name: "@plugkit/testing", version: "0.1.0" }),
    );
    const target = path.join(parent, "plugin");
    await runCreate([target, "--core", path.relative(process.cwd(), core)]);
    const manifest = JSON.parse(await readFile(path.join(target, "package.json"), "utf8")) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    expect(manifest.dependencies["@plugkit/core"]).toBe("file:../core");
    expect(manifest.devDependencies["@plugkit/testing"]).toBe("file:../testing");
  });

  it("records registry versions when no local core path is given", async () => {
    const parent = await mkdtemp(path.join(tmpdir(), "plugkit-"));
    directories.push(parent);
    const target = path.join(parent, "registry-plugin");
    await runCreate([target]);
    const manifest = JSON.parse(await readFile(path.join(target, "package.json"), "utf8")) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    expect(manifest.dependencies["@plugkit/core"]).toBe("^0.1.0");
    expect(manifest.devDependencies["@plugkit/testing"]).toBe("^0.1.0");
  });
});

describe("inspector", () => {
  it("proxies only the configured MCP url", async () => {
    const seen: string[] = [];
    const upstream = createServer((request, response) => {
      seen.push(request.url ?? "");
      response.writeHead(200, { "content-type": "application/json" });
      response.end(
        JSON.stringify({ jsonrpc: "2.0", id: 1, result: { protocolVersion: "2025-06-18" } }),
      );
    });
    await new Promise<void>((resolve) => upstream.listen(0, "127.0.0.1", () => resolve()));
    const address = upstream.address();
    if (!address || typeof address === "string") throw new Error("upstream failed");
    const inspector = await startInspector({ url: `http://127.0.0.1:${address.port}/mcp` });
    try {
      const page = await fetch(`${inspector.url}/`);
      expect(await page.text()).toContain("#7C5CFF");
      expect(INSPECTOR_SCRIPT).not.toContain("innerHTML");
      const rpc = await fetch(`${inspector.url}/rpc`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer local-test-key-0001",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }),
      });
      expect(rpc.status).toBe(200);
      expect(seen).toEqual(["/mcp"]);
      const missing = await fetch(`${inspector.url}/rpc?url=https://evil.example`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }),
      });
      expect(missing.status).toBe(200);
      expect(seen).toEqual(["/mcp", "/mcp"]);
      const bad = await fetch(`${inspector.url}/rpc`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "[",
      });
      expect(bad.status).toBe(400);
      const batch = await fetch(`${inspector.url}/rpc`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "[]",
      });
      expect(batch.status).toBe(400);
      expect((await fetch(`${inspector.url}/nope`)).status).toBe(404);
      const foreign = await fetch(`${inspector.url}/rpc`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: "https://evil.example" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }),
      });
      expect(foreign.status).toBe(403);
      const plain = await fetch(`${inspector.url}/rpc`, {
        method: "POST",
        headers: { "content-type": "text/plain", origin: "http://127.0.0.1" },
        body: "{}",
      });
      expect(plain.status).toBe(415);
      expect(seen).toEqual(["/mcp", "/mcp"]);
    } finally {
      await inspector.close();
      await new Promise<void>((resolve, reject) =>
        upstream.close((error) => (error ? reject(error) : resolve())),
      );
    }
  });

  it("reports an occupied inspector port without crashing or disturbing the listener", async () => {
    const occupied = createServer((_request, response) => response.end("existing listener"));
    await new Promise<void>((resolve) => occupied.listen(0, "127.0.0.1", resolve));
    const address = occupied.address();
    if (!address || typeof address === "string") throw new Error("occupied port failed");
    const target = "http://127.0.0.1:8787/mcp";
    try {
      await expect(startInspector({ url: target, port: address.port })).rejects.toThrow(
        new RegExp(`port ${address.port} is already in use.*--port`, "i"),
      );
      expect(await (await fetch(`http://127.0.0.1:${address.port}`)).text()).toBe(
        "existing listener",
      );
      const retry = await startInspector({ url: target });
      try {
        expect(retry.url).not.toBe(`http://127.0.0.1:${address.port}`);
        expect((await fetch(retry.url)).status).toBe(200);
      } finally {
        await retry.close();
      }
    } finally {
      await new Promise<void>((resolve, reject) =>
        occupied.close((error) => (error ? reject(error) : resolve())),
      );
    }
  });

  it("rejects credential and non-http targets", async () => {
    await expect(startInspector({ url: "http://user:secret@127.0.0.1/mcp" })).rejects.toThrow(
      /credentials/,
    );
    await expect(startInspector({ url: "file:///tmp/mcp" })).rejects.toThrow(/http/);
  });
});
