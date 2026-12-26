# AI GAME FACTORY

Independent game-generation pipeline. This folder does not modify the production site, Redis, or administrator authentication.

## Pipeline
1. Add a game brief to a persistent JobStore implementation.
2. Drain jobs with bounded concurrency (1 to 4 workers).
3. Generate a self-contained HTML game using the configured AI provider.
4. Apply static policy checks.
5. Run browser checks in a remote Chromium session. External network requests are blocked during testing.
6. Ask the model to repair failures and repeat, with at most five repair attempts.
7. Publish only a passing artifact through a PublishAdapter.

## Configuration
- AI_GENERATION_ENDPOINT
- AI_GENERATION_API_KEY
- AI_GENERATION_MODEL
- BROWSER_WS_ENDPOINT (remote Playwright Chromium CDP endpoint)
- FACTORY_MAX_REPAIR_ATTEMPTS (default 2, maximum 5)

Credentials must remain server-side. Never expose provider or browser credentials to generated games or browser clients.

## Publishing boundary
The production PublishAdapter remains intentionally disabled. It must only be connected after the live site's registration API contract and a scoped server-side credential are verified. It must not write directly to Redis or overwrite the game catalog.

## Current status
The generator protocol, static checks, remote browser tester, bounded queue orchestration, and unit tests are scaffolded. A concrete provider deployment, persistent queue/JobStore, production PublishAdapter, and production integration are still required. Tests have not yet been executed in a configured runtime.
