# AI GAME FACTORY

Independent game-generation pipeline. This folder does not modify the production site, Redis, or administrator authentication.

## Pipeline
1. Generate a game brief and self-contained HTML game.
2. Store it in an isolated temporary workspace.
3. Run static policy checks.
4. Run browser automation tests (Playwright adapter to be added).
5. Request repairs and repeat failed checks.
6. Hand only passing artifacts to a publish adapter.

## Publishing boundary
The publish adapter is intentionally disabled. It must only be connected after the production API contract is fully recovered and a scoped server-side credential is configured. It must not write directly to Redis.

## Environment
- AI_GENERATION_ENDPOINT
- AI_GENERATION_API_KEY
- AI_GENERATION_MODEL
- FACTORY_MAX_REPAIR_ATTEMPTS (default 2, maximum 5)

API credentials must remain server-side.

## Status
Bootstrap only. Provider protocol, browser runner, production adapter, and production integration remain unconnected.