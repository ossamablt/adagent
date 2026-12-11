# AdAgent — Agent Plan (MCP → real agent → launch)

Status when this plan starts:
- Monorepo: `web` (Next.js) + `server` (NestJS), pnpm workspaces, Node 26 (`.nvmrc`)
- Postgres on Neon + Prisma (`Product`, `Ad`), 10 Algerian products seeded
- `POST /generations` calls Groq directly and saves 3 ads (direct mode)
- `/mcp` endpoint (MCP TypeScript SDK v2, stateless) with 2 tools:
  `list_products`, `get_product` — both tested (valid id, unknown id, bad input)

Goal: the AI itself calls our MCP tools to read the product and save the ads.

---

## How to use this file (Sonnet works, Opus advises)

Setup once: `~/.claude/settings.json` → `"model": "sonnet"`, `"advisorModel": "opus"`.

For EACH phase, in order:
1. Say: "Read phase N in AGENT_PLAN.md. Show me your plan first, don't write code yet."
2. Approve the plan (or fix it).
3. Say: "Implement phase N."
4. Say: "Test it against the 'Done when' list and show me the results."
5. Say: "Ask me 3 questions about what you built. Don't continue until I answer them correctly."
6. Commit (only after I say yes).

One phase per session is enough. Rest is part of the plan.

## Rules for the agent (always)

- Never commit or push without my explicit "yes".
- Never print secrets (API keys, DB URLs, tokens) in the chat or logs.
- Every new env var goes into the Zod env check AND into `.env.example` (placeholder only).
- Install with `pnpm --filter <app> add ...`, never at the root.
- Small conventional commits: `feat(server): ...`, `fix(web): ...`, `chore: ...`.
- Tool errors are results (`isError: true` + a message that tells the AI what to do next), never crashes.
- Keep `ProductsService` / services as the only place that talks to Prisma. Tools and controllers call services.
- When unsure about an API (MCP SDK, Groq), check the official docs first and tell me which page you used.

---

## Phase 0 — Commit what works (10 min)

- [ ] Review the uncommitted MCP work (`/mcp`, `ProductsService`, `findById`, both tools).
- [ ] Commit: `feat(server): add MCP endpoint with list_products and get_product`

Done when: `git status` is clean and the commit is pushed.

---

## Phase 1 — `save_ad` tool (first tool that WRITES)

- [ ] Add `AdsService.create(...)` (if it doesn't exist) — the only place that writes ads.
- [ ] Register `save_ad` in `mcp.controller.ts`:
  - input (Zod `z.object`): `productId` (int, > 0), `language` (`ar` | `fr` | `en`),
    `title` (string, 3–80), `text` (string, 10–600), `cta` (string, 2–40), `runId` (string, optional — see Phase 4)
  - every field has `.describe(...)`
  - annotations: `readOnlyHint: false`, `destructiveHint: false`, `idempotentHint: false`
  - description: what it saves, that it must be called once per ad, and that the product must exist
  - unknown `productId` → `isError: true` + "No product with id X. Call list_products …"
  - success → returns the saved ad's id as text (and `structuredContent` if we add an `outputSchema`)

Done when (test with raw MCP calls or MCP Inspector):
- [ ] valid call → a new row in `Ad`, linked to the right product
- [ ] `productId: 99` → my `isError` message, nothing saved
- [ ] `title: ""` → rejected by the SDK before the handler runs
- [ ] `tools/list` shows 3 tools with clear descriptions

Questions I must answer: Why is `readOnlyHint` false here? Why one call per ad instead of one call for 3 ads? What stops the AI from saving an ad for a product that doesn't exist?

---

## Phase 2 — Protect `/mcp` (before anything goes public)

- [ ] New env var `MCP_TOKEN` (random, at least 32 characters). Add to Zod check + `.env.example`.
      Generate it with: `openssl rand -hex 32`
- [ ] A NestJS guard on `/mcp` that requires `Authorization: Bearer <MCP_TOKEN>`.
      Compare with a constant-time comparison (`crypto.timingSafeEqual`), not `===`.
- [ ] Missing or wrong token → 401, and the MCP handler never runs.
- [ ] Rate limit `/mcp` and `/generations` with `@nestjs/throttler` (start with something like 30 requests/minute per IP; tune later).

Done when:
- [ ] no header → 401
- [ ] wrong token → 401
- [ ] right token → tools work as before
- [ ] the web app (`/generations`) still works

Questions: Why constant-time comparison? Why protect `/mcp` before the tunnel and not after?

---

## Phase 3 — Public HTTPS address for development

Groq calls our MCP server from its own servers, so `localhost` is not reachable.

- [ ] Install and run a quick tunnel: `brew install cloudflared` → `cloudflared tunnel --url http://localhost:4000`
- [ ] New env var `PUBLIC_MCP_URL` (e.g. `https://xxxx.trycloudflare.com/mcp`). Add to Zod + `.env.example`.
- [ ] Note in README: the quick-tunnel URL changes every run; production uses the deployed URL (Phase 8).

Done when:
- [ ] a raw MCP `tools/list` call to `PUBLIC_MCP_URL` with the token works from outside (e.g. `curl`)
- [ ] the same call without the token returns 401

---

## Phase 4 — Agent mode (the important phase)

Add a NEW path next to the old one. Don't delete direct mode.

- [ ] Prisma: new model `AgentRun`
  - `id` (cuid), `productId`, `language`, `mode` (`agent` | `direct`), `model`,
    `status` (`running` | `succeeded` | `failed`), `durationMs`, `toolCalls` (Json), `error` (string?), `createdAt`
  - `Ad` gets an optional `runId` → relation to `AgentRun`
  - migration through `DIRECT_URL`
- [ ] `AgentService.run({ productId, language })`:
  1. create an `AgentRun` (status `running`)
  2. call Groq **Responses API** (`POST https://api.groq.com/openai/v1/responses`) with
     a `tools` entry of type `mcp` pointing at `PUBLIC_MCP_URL`, with `server_label: "adagent"`
     and the `Authorization: Bearer <MCP_TOKEN>` header
     (check Groq's Remote MCP docs for the exact field names before writing it)
  3. system prompt: role = ad writer for an Algerian online store; rules = use ONLY facts from `get_product`,
     never invent prices or sizes, exactly 3 ads, strong hook, short text, clear CTA, language as asked,
     call `save_ad` once per ad with the given `runId`
  4. user input: "Write 3 ads in {language} for product {productId} and save them. runId: {runId}"
  5. read the tool calls from the response, store them in `AgentRun.toolCalls`
  6. load the ads saved with this `runId`; if there are not exactly 3 → status `failed` with a clear error
  7. update `AgentRun` (status, durationMs)
- [ ] The model stays behind the `LlmProvider` idea: Groq-specific code lives in one place.
- [ ] Env var `GENERATION_MODE` = `agent` | `direct` (default `direct` until agent mode passes all checks).
- [ ] `POST /generations` uses the mode from env and returns `{ runId, mode, ads, toolCalls }`.

Done when:
- [ ] agent mode: product 4 in Arabic → 3 ads saved with the same `runId`, all with the right price and size
- [ ] `toolCalls` shows `get_product` then 3× `save_ad` (maybe `list_products` too — that's fine)
- [ ] unknown product → run `failed` with a readable error, no crash, no ads saved
- [ ] switching `GENERATION_MODE=direct` still works exactly as before

Questions: Who decides which tool to call now — my code or the model? Why keep direct mode? What does `runId` let us do that timestamps can't?

---

## Phase 5 — Show the agent working (the demo moment)

- [ ] Web: under the 3 ad cards, an "Agent steps" panel from `toolCalls`:
      `1. get_product(id: 4) ✓`, `2. save_ad ✓`, … with the time of the run
- [ ] Badge showing the mode (`agent` / `direct`) and the model name
- [ ] History page `/history`: last 20 runs (product, language, mode, status, duration), click → the 3 ads + steps

Done when:
- [ ] a stranger can understand from the screen that an AI used tools by itself
- [ ] Arabic stays right-to-left everywhere

---

## Phase 6 — Evals (what separates AI engineers from API callers)

- [ ] `server/evals/cases.json`: 10 fixed cases (different products × ar / fr / en)
- [ ] `pnpm --filter server eval` runs all cases in agent mode and checks, for each:
  - exactly 3 ads saved for the run
  - language is right (Arabic: Arabic script; French/English: Latin script)
  - the product's price appears correctly when a price is mentioned; no other prices invented
  - each ad has title, text, cta within the length limits
  - run status `succeeded`, duration recorded
- [ ] Prints a table: case, pass/fail, duration; exits with code 1 if any case fails
- [ ] Rule from now on: every prompt change → run evals before committing

Done when: evals run end-to-end and I understand every check.

---

## Phase 7 — Clean-up and hardening

- [ ] Logging: one structured log line per run (runId, mode, model, durationMs, status) — no secrets
- [ ] Timeouts: Groq call has a timeout (e.g. 30 s) and a clear error
- [ ] `sslmode=verify-full` in both DB URLs
- [ ] Remove anything unused (old CORS config if Next.js proxies everything)
- [ ] `pnpm -r build` and `pnpm -r lint` pass

---

## Phase 8 — Deploy

- [ ] Server → Railway or Render (Node 26, `pnpm --filter server build`, run migrations on deploy with `DIRECT_URL`)
- [ ] Web → Vercel (root = `web`, `API_URL` = deployed server URL)
- [ ] `PUBLIC_MCP_URL` = deployed `https://<server>/mcp` (no more tunnel)
- [ ] All env vars set in the dashboards, nothing from `.env` uploaded
- [ ] Smoke test in production: one run in each language

---

## Phase 9 — Launch

- [ ] README: what it does, architecture diagram, "Engineering decisions" section
      (env validation, LLM behind an interface, MCP tools with error design, token + rate limit,
      agent runs with traces, evals, direct-mode fallback), how to run locally, screenshots
- [ ] 60-second demo video: pick product → agent steps appear → 3 ads → history
- [ ] Post on X and LinkedIn with the demo + live link + repo link
- [ ] Pin the repo on GitHub, add to portfolio (majidblt.vercel.app)
- [ ] Open 2–3 "good first issue" issues (e.g. TikTok format, Darija, dark/light toggle)
