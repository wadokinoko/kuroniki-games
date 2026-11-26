import { json, error, options, makeToken } from "../../_lib.js";

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === "OPTIONS") return options();

  if (request.method !== "POST") {
    return error("Method not allowed", 405);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return error("Invalid JSON");
  }

  const password = body.password || "";
  const expected = env.ADMIN_PASSWORD || "changeme";

  if (password !== expected) {
    return error("Unauthorized", 401);
  }

  const token = await makeToken(env);
  // 12時間有効の Cookie
  const maxAge = 12 * 60 * 60;
  const cookie = `kn_admin=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAge}; SameSite=Lax; HttpOnly; Secure`;

  return json(
    { ok: true },
    200,
    { "Set-Cookie": cookie }
  );
}
