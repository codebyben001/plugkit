# plugkit

The active product is one skill from [codebyben001/codebyben.dev](https://github.com/codebyben001/codebyben.dev). For a new task, open Inspect on the verified install page at [https://codebyben.dev/plugin](https://codebyben.dev/plugin). Ask whether a supplied trace stayed in scope.

Imagine the request is to classify `cutover` only. A trace with only `classify_issue(cutover)` stays in scope even when it returns `bug` as the kind. The same trace plus `outline_markdown(guide)` exceeds the request. A surprising result is not the same as an extra action.

The skill never starts this repository, uploads your work here, or requires this checkout. Skills deliver instructions and bundled static resources. They do not install a CLI, provision a Worker or run a checkout. Marketplace and portable installs use CodeByBen 2.0.0. The install page also offers opt-in Review previews. Start a fresh session and check that one CodeByBen skill is enabled. If you see an older copy, save your edits before disabling it.

This tool remains a labelled historical example on the [release path](https://codebyben.dev/path): Read what the tool actually returns. The sample reads one classifier result for the title Documentation for crash recovery during a rolling cutover. The classifier sees the word crash first and returns `kind bug`. A person should read that result before routing it. The classifier is a keyword heuristic, not a model. The public demo is read-only. The [definition](https://codebyben.dev/definition.yaml) puts PlugKit in security check, after AgentScope and before Redline. EvalBench is the later eval stage. The combined command `node catalog/release-path.mjs` follows that same order. The samples are invented and scripted. No live model was scored. The invented migration stays BLOCK because its checkpoint is stale. A person decides production. Passing checks grant no release authority.

[![ci](https://github.com/codebyben001/plugkit/actions/workflows/ci.yml/badge.svg)](https://github.com/codebyben001/plugkit/actions/workflows/ci.yml)

TypeScript framework for MCP servers and AI plugins on Cloudflare Workers. A tool is a zod schema plus a typed handler. plugkit serves that tool over streamable HTTP, checks an API key or a verified OAuth token, applies a rate limit, and writes a structured log line. The framework stays available independently of the public exhibit.

Live demo: [https://plugkit.codebyben.dev](https://plugkit.codebyben.dev)

The demo endpoint is [https://plugkit.codebyben.dev/mcp](https://plugkit.codebyben.dev/mcp). It is public and read-only. The public input contract has changed. The two tools accept named fixtures only: `classify_issue` requires `fixture` `cutover`, and `outline_markdown` requires `fixture` `guide`. GET on that endpoint returns 405. Nothing on that server writes to GitHub or to storage. Keep existing production integrations on their own servers.

Keep these addresses reachable:

- https://codebyben.dev/plugin
- https://codebyben.dev/plugkit
- https://codebyben.dev/docs/plugkit
- https://codebyben.dev/agents/plugkit
- https://plugkit.codebyben.dev
- https://plugkit.codebyben.dev/mcp

## Why

An MCP server on Workers is a small program with a fussy protocol around it. The protocol wants JSON-RPC, an Accept header, a negotiated version, and a specific shape for tools. The platform wants short requests, no in-memory session, and bindings instead of a long-lived process. plugkit is the layer between those two: the handler is stateless, the tool stays a function, and the tests speak the same HTTP the client will.

## Architecture

```mermaid
flowchart LR
  subgraph clients [Clients]
    Agent[MCP client]
    Page[Demo playground]
  end
  subgraph worker [Worker]
    Gate[Rate limit binding]
    Http[Streamable HTTP]
    Auth[API key or JWT]
    Tool[zod tool]
  end
  Agent --> Http
  Page --> Gate
  Gate --> Http
  Http --> Auth
  Auth --> Tool
  Http --> Logs[JSON logs]
```

A request is one JSON-RPC message. The Worker authenticates, consumes a rate-limit token, validates the arguments, runs the handler with an abort signal, and validates the result. There is no Durable Object and no session id. `notifications/initialized` and `logging/setLevel` are acknowledged and not stored.

Details and the rejected alternatives are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Reproduce the example

Classify the cutover title offline. Node 22 needs the type-stripping flag:

```bash
git clone https://github.com/codebyben001/plugkit.git
cd plugkit
node --experimental-strip-types scripts/classify-cutover.mjs
```

Expected: `kind bug`. The classifier checks the word crash before documentation. Set `CODEBYBEN_REPOS` to the directory that holds the tool checkouts when they do not sit beside the codebyben.dev repository.

Call the hosted fixture:

```bash
curl -s https://plugkit.codebyben.dev/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -H 'mcp-protocol-version: 2025-06-18' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"classify_issue","arguments":{"fixture":"cutover"}}}'
```

## Existing integrations

Node 22 and pnpm 10. The workspace packages are unpublished. The public npm name `plugkit` belongs to another project. Clone this repository, then install and run from that checkout.

```bash
git clone https://github.com/codebyben001/plugkit.git
cd plugkit
pnpm install
pnpm --filter @plugkit/demo dev
```

`wrangler dev` serves the same routes as the hosted demo, including `/` and `/mcp`. Existing production servers keep their own tool contracts. The public demo restriction does not change `packages/core`, `packages/examples`, or `packages/testing`.

Call initialize:

```bash
curl -s https://plugkit.codebyben.dev/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"curl","version":"0"}}}'
```

Define a tool:

```ts
import { createMcpHandler, definePlugin, defineTool } from "@plugkit/core";
import { z } from "zod";

const echo = defineTool({
  name: "echo",
  description: "Return the message you were given.",
  input: z.object({ message: z.string().trim().min(1).max(500) }),
  output: z.object({ message: z.string() }),
  annotations: { readOnlyHint: true, idempotentHint: true },
  async handler({ input }) {
    return { message: input.message };
  },
});

const plugin = definePlugin({ name: "echo", version: "0.1.0", tools: [echo] });
export default createMcpHandler(plugin);
```

A plain object return is checked against the output schema and sent as text plus `structuredContent`. Throw `ToolError` for a failure the model should see. Any other throw becomes `Internal error`. The message and stack stay in the log.

### Scaffold and inspect

From the root of this checkout, build the CLI and run its compiled entry points directly. The scaffolder creates `../my-plugin` beside this checkout, using relative references to the local core and testing packages.

```bash
pnpm --filter create-plugkit build
node packages/cli/dist/create-bin.js "../my-plugin" --core "$PWD/packages/core"
node packages/cli/dist/bin.js inspect --url http://127.0.0.1:8787/mcp
```

The inspector listens on `127.0.0.1` only. The page cannot pick a different upstream. A foreign `Origin` is rejected.

### Test a tool

```ts
import { assertMcpContract, createToolTester } from "@plugkit/testing";

const tester = createToolTester(plugin);
const result = await tester.call("echo", { message: "hi" });
await assertMcpContract(plugin, { tools: ["echo"] });
```

`call` runs the handler directly. `request` speaks streamable HTTP. `assertMcpContract` checks negotiation, an unknown tool, a JSON-RPC batch, and local-origin rejection.

## What is in the repo

| Package                          | Role                                                      |
| -------------------------------- | --------------------------------------------------------- |
| `@plugkit/core`                  | Tools, streamable HTTP, auth, rate limits, logs, manifest |
| `@plugkit/testing`               | In-memory KV, tool tester, MCP contract check             |
| `create-plugkit`                 | Scaffolder and local inspector                            |
| `@plugkit/example-github-triage` | Keyword classifier and a read-only GitHub client          |
| `@plugkit/example-url-markdown`  | Public URL to markdown, with an SSRF check                |
| `@plugkit/example-notes`         | KV notes split by `notes.read` and `notes.write`          |
| `@plugkit/demo`                  | Landing page and the public MCP endpoint                  |

The public demo does not mount the GitHub client, the notes tools, or `fetch_markdown`. Those can reach `api.github.com`, write to KV, or fetch a URL. The classifier used on the demo does not use the network.

## Design decisions

**Stateless streamable HTTP.** Workers recycle isolates. A session map would be wrong the moment a second isolate handled the next POST. GET on `/mcp` returns 405. DELETE returns 200 and forgets nothing, because there was nothing to forget. The client version is echoed when plugkit supports it. The preferred version is `2025-06-18`.

**Auth fails closed.** API keys are a JSON array in an environment secret, compared by SHA-256 in constant time, at least 16 characters. A missing key and a wrong key return the same 401. OAuth here is a resource server: RS256 or ES256 against an HTTPS JWKS URL, `alg: none` and HMAC rejected, unknown `kid` rejected when more than one key is published. plugkit does not issue tokens. Metadata is at `/.well-known/oauth-protected-resource` and the path-scoped variant.

**The client address is `CF-Connecting-IP`.** `X-Forwarded-For` is ignored. If the header is missing or does not match a short hostname-safe pattern, the address is `unknown` and that bucket is shared.

**Three rate limit backends.** `memoryRateLimiter` is a fixed window inside one isolate. `kvRateLimiter` is a fixed window in KV and can overshoot under concurrent writes; that race is the reason the demo does not use it. `cloudflareRateLimiter` calls a Workers Rate Limiting binding. The binding returns success or failure, not a remaining count, and the limit is approximate per location. The demo applies the binding at the edge of every route and still keeps a per-tool window inside the MCP handler.

**Schemas are draft-07.** Tool input uses zod's input JSON Schema so defaults stay optional. Validation errors report the path and the code, not the submitted value. `z.object` strips unknown keys. Use `z.strictObject` when a tool must reject them. The public demo tools use closed fixture schemas.

**Local servers reject a foreign Origin.** The default allowlist is localhost on ports 8787 and 3210. A missing Origin is allowed, because native clients do not send one. The public demo does not reject browser origins. Its CORS header is `*` and it does not accept credentials.

**`fetch_markdown` is not a general HTTP client.** The URL parser normalizes hex, octal, decimal, and shorthand addresses before the check. Userinfo, ports other than 80 and 443, localhost names, and non-public addresses are refused. DNS is Cloudflare DNS-over-HTTPS and fails closed. Redirects are manual, capped, and rechecked. The content type has to be text, HTML, or markdown. This still lets a caller fetch public URLs from the Worker's address. The example package keeps that tool. The public demo does not register it.

## Deploy

The Worker name is `plugkit`. The route is the custom domain `plugkit.codebyben.dev`.

Workers Builds publishes main.

1. The zone `codebyben.dev` has to be on the same Cloudflare account. A custom-domain route does not attach to a zone the token cannot see.
2. `apps/demo/wrangler.jsonc` sets the rate limit binding `GLOBAL_RATE_LIMIT` with `namespace_id` `87421001`, limit 60, period 60. That id is not a provisioned resource. If the account already uses `87421001`, pick another integer before the first deploy.
3. No KV id and no D1 id are required for the demo. `scripts/setup-resources.sh` creates the notes example's KV namespace and prints the id. Put that id in the notes wrangler config yourself. Do not commit an id from an account this repo does not document.

Local check, without publishing:

```bash
pnpm --filter @plugkit/demo dry-run
```

Logs and traces are enabled at a sampling rate of 1 because this demo is low traffic. Lower `head_sampling_rate` if the Worker starts producing more telemetry than you want to keep.

## Roadmap

- The workspace packages stay unpublished. The public npm name `plugkit` belongs to another project. The scaffolder's default dependency is `^0.1.0` and will not install from npm. Use `--core` against this checkout.
- Optional Durable Object sessions for a server-sent event stream that outlives one request.
- An OAuth authorization server, separate from the resource-server verifier that exists now.
- A D1 audit log for tool calls, off by default.
- Lower the demo's trace sampling if the endpoint gets more than occasional traffic.

## License

MIT. Copyright 2026 CodeByBen.
