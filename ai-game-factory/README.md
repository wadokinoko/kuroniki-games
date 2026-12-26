# AI GAME FACTORY

Independent game-generation pipeline. The existing production catalog, admin login, and game data remain isolated.

## Pipeline
1. Queue a game brief in the dedicated Cloudflare D1 database `kuro-ai-factory-jobs`.
2. Drain jobs with bounded concurrency (1 to 4 workers).
3. Generate a self-contained HTML5 game using the configured AI provider.
4. Apply static policy checks.
5. Run browser checks in remote Chromium. External requests are blocked during testing.
6. Ask the model to repair failures, with a configurable maximum of five retries.
7. Publish only a passing artifact to the separate public Vercel Blob store.

## Config
- `AI_GATEWAY_API_KEY` (optional on Vercel when OIDC is enabled)
- `AI_GENERATION_MODEL`
- `AI_GATEWAY_ENDPOINT` (optional)
- `BROWSER_WS_ENDPOINT`
- `BROWSER_WS_TOKEN` (encrypted Cloudflare API token with Browser Run - Edit permission)
- `FACTORY_QUEUE_URL` (dedicated Cloudflare queue Worker URL)
- `FACTORY_QUEUE_TOKEN` (shared secret, encrypted)
- `BLOB_READ_WRITE_TOKEN`
- `FACTORY_CONTROL_TOKEN`
- `FACTORY_MAX_REPAIR_ATTEMPTS` (default 2, maximum 5)

All credentials must remain server-side. Never pass secrets into generated HTML or browser clients.

## Hosting and publishing
A separate Vercel project `kuro-ai-game-factory` uses root directory `ai-game-factory`, Tokyo function region (`hnd1`), and its own public Blob store `kuro-ai-factory-games`. A dedicated Cloudflare Worker `kuro-ai-factory-queue` is bound to the isolated D1 database. The production catalog database is not used for factory queue storage.

The Blob adapter refuses to publish unless the browser test report is fully passing. Catalog registration is intentionally not connected yet: the live site's API requires its existing administrator session, and a scoped factory-to-catalog endpoint must be added before automatic catalog writes can be enabled.

## Current status
Implemented: provider interface, static checks, bounded repair pipeline, remote browser tester, Cloudflare D1 queue adapter, Blob publishing adapter, and unit tests.

Still required: configure and verify browser credentials and AI provider access, run the complete end-to-end test, and add a scoped catalog registration endpoint. No production deployment to `kuro.devs.surf` has been made.
