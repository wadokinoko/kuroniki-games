# AI GAME FACTORY

An isolated AI game-generation pipeline. The existing `kuro.devs.surf` production catalog, administrator login, and game data are not modified.

## Execution flow

1. GitHub Actions starts one scheduled run per hour (UTC).
2. The runner obtains a short-lived GitHub OIDC identity token. No long-lived GitHub secret is required.
3. The Vercel API verifies the repository, workflow, event, and allowed branch claims.
4. Vercel AI Gateway generates one self-contained offline HTML5 game.
5. GitHub Actions launches local Chromium, blocks external network requests, and checks rendering and runtime errors.
6. Failed browser checks can be sent back as repair context, with at most three generation attempts.
7. Only a passing game is uploaded to the separate Vercel Blob store.

## Configuration

Vercel project environment:
- `AI_GENERATION_MODEL` (currently configured to a free-preview model)
- `BLOB_READ_WRITE_TOKEN`
- Vercel OIDC enabled for AI Gateway access

GitHub Actions:
- `contents: read`
- `id-token: write`
- No static API token or Cloudflare credential is needed.

## Cost and limits

The workflow creates at most one game per scheduled run. It does not switch to a paid model if the configured free model is unavailable. A model/provider limit, Vercel quota, or Blob storage quota can stop a run. A zero-cost guarantee cannot be made for third-party infrastructure, so the workflow must fail closed rather than choose a paid fallback.

## Publishing boundary

Passing artifacts are stored in the separate public Vercel Blob store. Automatic insertion into the existing `kuro.devs.surf` catalog is intentionally not enabled: that site's administrator API and catalog schema have not been integrated or tested. The existing production catalog remains untouched.
