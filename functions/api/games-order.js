import { json, error, options, isAdmin } from "../_lib.js";

export async function onRequest({ request, env }) {
  if (request.method === "OPTIONS") return options();
  if (request.method === "GET") {
    let value = [];
    try { value = JSON.parse(await env.KV.get("gamesOrder") || "[]"); } catch {}
    return json(Array.isArray(value) ? value : []);
  }
  if (request.method === "PUT") {
    if (!(await isAdmin(request, env))) return error("Unauthorized", 401);
    let body;
    try { body = await request.json(); } catch { return error("Invalid JSON"); }
    if (!Array.isArray(body.order) || body.order.length > 1000 || body.order.some(k => typeof k !== "string" || k.length > 2048)) {
      return error("Invalid order");
    }
    const order = [...new Set(body.order)];
    await env.KV.put("gamesOrder", JSON.stringify(order));
    return json({ ok: true, order });
  }
  return error("Method not allowed", 405);
}
