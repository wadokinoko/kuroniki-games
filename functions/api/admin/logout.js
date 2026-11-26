import { json, options } from "../../_lib.js";

export async function onRequest(context) {
  const { request } = context;

  if (request.method === "OPTIONS") return options();

  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  // Cookie を消す
  const cookie = "kn_admin=; Path=/; Max-Age=0; SameSite=Lax; HttpOnly; Secure";

  return json({ ok: true }, 200, { "Set-Cookie": cookie });
}
