import { json, error, options, isAdmin } from "../_lib.js";

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === "OPTIONS") return options();
  if (request.method === "GET") {
    const raw = await env.KV.get("catalogMeta");
    if (!raw) return json({});
    try { return json(JSON.parse(raw) || {}); } catch { return json({}); }
  }
  if (request.method === "POST" || request.method === "DELETE") {
    if (!(await isAdmin(request, env))) return error("Unauthorized", 401);
    let body;
    try { body = await request.json(); } catch { return error("Invalid JSON"); }
    const url = typeof body.url === "string" ? body.url.trim() : "";
    if (!/^https?:\/\//i.test(url)) return error("Valid URL required");
    let data = {};
    try { data = JSON.parse(await env.KV.get("catalogMeta") || "{}") || {}; } catch {}
    if (request.method === "DELETE") delete data[url];
    else {
      const series = typeof body.series === "string" ? body.series.trim().slice(0, 60) : "";
      const genre = Array.isArray(body.genre) ? body.genre.filter(x => typeof x === "string").map(x => x.trim().slice(0, 40)).filter(Boolean).slice(0, 8) : [];
      const image = typeof body.image === "string" ? body.image.trim().slice(0, 1000) : "";
      const description = typeof body.description === "string" ? body.description.trim().slice(0, 500) : "";
      if (image && !/^https?:\/\//i.test(image)) return error("Valid image URL required");
      data[url] = { series, genre: genre.length ? genre : ["その他"], featured: body.featured === true, image, description };
    }
    await env.KV.put("catalogMeta", JSON.stringify(data));
    return json({ ok: true });
  }
  return error("Method not allowed", 405);
}
