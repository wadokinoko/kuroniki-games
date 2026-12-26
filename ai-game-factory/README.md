# AI GAME FACTORY

Independent game-generation pipeline. Production catalog, admin login, and existing Redis keys are not modified by this branch.

## Pipeline
1. Queue a game brief in the dedicated `kuro:ai-factory:v1` Redis namespace.
2. Drain jobs with bounded concurrency (1 to 4 workers).
3. Generate a self-contained HTML5 game using the configured AI provider.
4. Apply static policy checks.
5. Run browser checks in remote Chromium. External requests are blocked during testing.
6. Ask the model to repair failures, with a configurable maximum of five retries.
7. Publish only a passing artifact to the separate public Vercel Blob store.

## Config
- `AI_GATEWAY_API_KEY` (optional on Vercel when OIDC is enabled)
- `AI_GENERATION_MODEL` (provider/model identifier configured server-side)
- `AI_GATEWAY_ENDPOINT` (optional; defaults to the Vercel AI Gateway Chat Completions endpoint)
- `BROWSER_WS_ENDPOINT` (Cloudflare Browser Rendering CDP WebSocket endpoint)
- `BROWSER_WS_TOKEN` (encrypted Cloudflare API token with Browser Run - Edit permission)
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`
- `BLOB_READ_WRITE_TOKEN` (created by the factory project's Blob store)
- `FACTORY_CONTROL_TOKEN` (required for queue and worker API requests)
- `FACTORY_MAX_REPAIR_ATTEMPTS` (default 2, maximum 5)

All credentials must remain server-side. Never pass secrets into generated HTML or browser clients.

## Hosting and publishing
A separate Vercel project `kuro-ai-game-factory` has been created with root directory `ai-game-factory`, Tokyo function region (`hnd1`), and project OIDC enabled. Its own public Blob store `kuro-ai-factory-games` is connected in Tokyo. Generated game pages are hosted on a separate origin and do not share the catalog site's browser storage.

The Blob adapter refuses to publish unless the browser test report is fully passing. Catalog registration is intentionally not connected yet: the live site's API requires the existing administrator session, and a scoped factory-to-catalog endpoint must be added before automatic catalog writes can be enabled. The production catalog and Redis keys are not written by this branch.

## Current status
Implemented: provider interface, static checks, bounded repair pipeline, remote browser tester, Redis-backed queue adapter, Blob publishing adapter, and unit tests.

Still required: configure server-side provider and browser credentials, deploy the worker runtime, execute CI tests, and add a scoped catalog registration endpoint. No production site deployment has been made from this branch.
