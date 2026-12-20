/**
 * Shared helpers for くろニキGAMES API
 * Uses Cloudflare KV binding named "KV"
 */

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Cookie",
  "Access-Control-Allow-Credentials": "true",
};

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS,
      ...extraHeaders,
    },
  });
}

export function error(msg, status = 400) {
  return json({ error: msg }, status);
}

export function options() {
  return new Response(null, { status: 204, headers: CORS });
}

/** Simple session token (HMAC-like with secret) */
export async function makeToken(env) {
  const secret = env.ADMIN_PASSWORD || "changeme";
  const ts = Date.now().toString(36);
  const data = new TextEncoder().encode(secret + ":" + ts);
  const hash = await crypto.subtle.digest("SHA-256", data);
  const hex = Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 24);
  return ts + "." + hex;
}

export async function verifyToken(token, env) {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [ts, hex] = parts;
  const age = Date.now() - parseInt(ts, 36);
  // 12時間有効
  if (isNaN(age) || age < 0 || age > 12 * 60 * 60 * 1000) return false;

  const secret = env.ADMIN_PASSWORD || "changeme";
  const data = new TextEncoder().encode(secret + ":" + ts);
  const hash = await crypto.subtle.digest("SHA-256", data);
  const expected = Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 24);
  return hex === expected;
}

export function getCookie(request, name) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export async function isAdmin(request, env) {
  const token = getCookie(request, "kn_admin");
  return verifyToken(token, env);
}

export async function getGames(env) {
  const raw = await env.KV.get("games");
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export async function saveGames(env, list) {
  await env.KV.put("games", JSON.stringify(list));
}

export async function getPlays(env) {
  const raw = await env.KV.get("plays");
  if (!raw) return {};
  try {
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

export async function savePlays(env, plays) {
  await env.KV.put("plays", JSON.stringify(plays));
}

export async function getChat(env) {
  const raw = await env.KV.get("chat");
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export async function saveChat(env, messages) {
  // 最新100件だけ保持
  const trimmed = messages.slice(-100);
  await env.KV.put("chat", JSON.stringify(trimmed));
}

export function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
