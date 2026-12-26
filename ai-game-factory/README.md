# AI GAME FACTORY

An isolated autonomous game-generation pipeline. The existing `kuro.devs.surf` catalog, administrator login, ranking data, and production game records are not modified by this factory.

## Runtime architecture

1. Cloudflare Cron invokes the dedicated scheduler once per hour (UTC).
2. The scheduler inserts one deterministic hourly job into the dedicated Cloudflare D1 database. Duplicate Cron deliveries do not create duplicate jobs.
3. The scheduler calls the isolated Vercel Preview worker endpoint for the current hourly slot.
4. Vercel AI Gateway generates one original, self-contained offline HTML5 game using the configured model.
5. Cloudflare Browser Rendering checks the generated game in an isolated browser.
6. The pipeline retries failed quality checks within its configured attempt limit.
7. Only passing games are published to the separate Vercel Blob store.

## Cloudflare resources

- Queue API Worker: `kuro-ai-factory-queue`
- Scheduler Worker: `kuro-ai-game-factory-scheduler`
- Dedicated D1 database: `kuro-ai-factory-jobs`
- Hourly Cron: `0 * * * *`

## Vercel project

The isolated project is `kuro-ai-game-factory`. It uses the `ai-game-factory/bootstrap` branch as a Preview deployment. AI Gateway OIDC is used where available. Browser Rendering and Blob credentials are stored as server-side environment variables.

The worker endpoint is limited to one current-hour trigger and can only drain jobs already inserted into the private D1 queue. Job creation remains protected by the server-side control token and the queue API has its own bearer secret.

## Cost and limits

The scheduler queues at most one new game per hour. The configured model is a free-preview model, but third-party free availability and quotas are not guaranteed. If the free model, browser, Vercel, or storage quota is unavailable, the run must fail rather than silently switching to a paid model. This does not promise unlimited generation or zero cost under every provider condition.

## Publishing boundary

Passing artifacts are stored in the separate public Vercel Blob store. Automatic insertion into the existing `kuro.devs.surf` catalog is intentionally not enabled yet: the production site's catalog schema and administrator API have not been integrated and tested. The existing production catalog remains untouched.
