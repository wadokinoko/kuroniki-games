/**
 * Hourly Cloudflare Cron scheduler for AI GAME FACTORY.
 * Uses a per-worker ES256 keypair stored only in the dedicated D1 database.
 * Vercel receives only the public JWK; no shared bearer secret is transferred.
 */
const KEY_ID = "factory-scheduler";
const ISSUER = "kuro-ai-game-factory-scheduler";
const AUDIENCE = "kuro-ai-game-factory";

function b64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\\+/g, "-").replace(/\\//g, "_");
}

async function signingKeys(env) {
  let row = await env.JOBS.prepare(
    "SELECT private_jwk, public_jwk FROM factory_signing_keys WHERE key_id = ?"
  ).bind(KEY_ID).first();

  if (!row) {
    const pair = await crypto.subtle.generateKey(
      { name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]
    );
    const privateJwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
    const publicJwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
    const now = Math.floor(Date.now() / 1000);
    await env.JOBS.prepare(
      "INSERT OR IGNORE INTO factory_signing_keys (key_id, private_jwk, public_jwk, created_at) VALUES (?, ?, ?, ?)"
    ).bind(KEY_ID, JSON.stringify(privateJwk), JSON.stringify(publicJwk), now).run();
    row = await env.JOBS.prepare(
      "SELECT private_jwk, public_jwk FROM factory_signing_keys WHERE key_id = ?"
    ).bind(KEY_ID).first();
  }

  if (!row) throw new Error("signing_key_initialization_failed");
  return { privateJwk: JSON.parse(row.private_jwk), publicJwk: JSON.parse(row.public_jwk) };
}

async function signRequest(env) {
  const { privateJwk } = await signingKeys(env);
  const key = await crypto.subtle.importKey(
    "jwk", privateJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]
  );
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(new TextEncoder().encode(JSON.stringify({ alg: "ES256", typ: "JWT" })));
  const payload = b64url(new TextEncoder().encode(JSON.stringify({
    iss: ISSUER, aud: AUDIENCE, sub: "hourly-cron", iat: now, exp: now + 300
  })));
  const signingInput = header + "." + payload;
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(signingInput)
  );
  return signingInput + "." + b64url(new Uint8Array(signature));
}

const IDEAS = [
  { title: "Neon Courier", genre: "arcade", description: "A compact top-down delivery game through a glowing city. Collect parcels, avoid traffic, and reach the destination before time runs out.", controls: ["Arrow keys or WASD to move", "Space to pick up or deliver"] },
  { title: "Orbit Garden", genre: "puzzle", description: "Arrange small planets into stable orbital paths. Solve increasingly tricky layouts using momentum and gravity-themed switches.", controls: ["Arrow keys to select", "Space to rotate an orbit", "R to restart"] },
  { title: "Pocket Rally", genre: "racing", description: "A short precision time trial on a winding miniature circuit. Keep control through corners and beat the target time.", controls: ["Arrow keys or WASD to steer", "Up to accelerate", "Down to brake"] },
  { title: "Signal Keeper", genre: "strategy", description: "Route signals across a small grid, connecting every station while avoiding overloaded paths.", controls: ["Click or tap tiles to rotate", "R to restart"] },
  { title: "Cloud Hopper", genre: "platformer", description: "A cheerful single-screen platform game about hopping between moving clouds and collecting stars.", controls: ["Arrow keys or A/D to move", "Space to jump"] },
  { title: "Deep Sea Sorter", genre: "casual", description: "Sort drifting underwater objects into the correct collection zones before the current gets too strong.", controls: ["Arrow keys to move", "Space to collect or release"] },
  { title: "Pixel Goal", genre: "sports", description: "A quick one-player football challenge. Aim shots around moving defenders and score as many goals as possible.", controls: ["Arrow keys to aim", "Space to shoot"] },
  { title: "Clockwork Lab", genre: "logic", description: "Build a working chain of gears and switches to move a tiny machine from its start point to the goal.", controls: ["Click or tap components to rotate", "R to restart"] },
  { title: "Meteor Miner", genre: "arcade", description: "Pilot a small mining craft through a meteor field, collecting ore while managing limited fuel.", controls: ["Arrow keys or WASD to move", "Space to activate the tool"] },
  { title: "Lantern Maze", genre: "adventure", description: "Explore a compact maze where the visible path changes when lanterns are switched on and off.", controls: ["Arrow keys or WASD to move", "Space to toggle lantern"] },
  { title: "Tiny Tower Works", genre: "simulation", description: "Stack rooms and balance a tiny tower's energy, space, and visitor needs in a short management challenge.", controls: ["Click or tap to place rooms", "R to restart"] },
  { title: "Windboard Sprint", genre: "sports", description: "Ride a windboard across a series of short courses, timing jumps and collecting route markers.", controls: ["Arrow keys to steer", "Space to jump"] }
];

function makeBrief(slot) {
  const idea = IDEAS[slot % IDEAS.length];
  const hourLabel = new Date(slot * 3600000).toISOString().replace("T", " ").slice(0, 13);
  return {
    title: idea.title + " " + hourLabel,
    genre: idea.genre,
    description: idea.description,
    controls: idea.controls,
    targetPlayMinutes: 3
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return Response.json({ ok: true, service: "kuro-ai-game-factory-scheduler" });
    }
    if (request.method === "GET" && url.pathname === "/public-key") {
      if (!env.JOBS) return Response.json({ error: "database_unavailable" }, { status: 503 });
      const { publicJwk } = await signingKeys(env);
      return Response.json({ kty: publicJwk.kty, crv: publicJwk.crv, x: publicJwk.x, y: publicJwk.y, ext: true, key_ops: ["verify"] }, {
        headers: { "Cache-Control": "public, max-age=300" }
      });
    }
    return Response.json({ error: "not_found" }, { status: 404 });
  },

  async scheduled(controller, env) {
    if (!env.JOBS || !env.FACTORY_WORKER_URL) throw new Error("scheduler_configuration_missing");

    const slot = Math.floor(controller.scheduledTime / 3600000);
    const id = "auto-" + slot;
    const now = Math.floor(Date.now() / 1000);
    const brief = makeBrief(slot);

    await env.JOBS.prepare(
      "INSERT INTO factory_jobs (id, brief_json, status, created_at, updated_at) VALUES (?, ?, 'queued', ?, ?) ON CONFLICT(id) DO NOTHING"
    ).bind(id, JSON.stringify(brief), now, now).run();

    const pending = await env.JOBS.prepare(
      "SELECT id FROM factory_jobs WHERE status = 'queued' ORDER BY created_at ASC LIMIT 1"
    ).first();
    if (!pending) return;

    const token = await signRequest(env);
    const response = await fetch(env.FACTORY_WORKER_URL, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ source: "cloudflare-cron", slot: id }),
      signal: AbortSignal.timeout(55000)
    });
    if (!response.ok) throw new Error("factory_worker_http_" + response.status);
  }
};
