import { json, error, options, isAdmin, getGames, getPlays } from "../_lib.js";

const KEY = "highlights";
const empty = () => ({ items: {}, pinned: [], popularity: {} });
async function read(env) {
  try {
    const value = JSON.parse(await env.KV.get(KEY) || "null");
    return value && typeof value === "object" ? {
      items: value.items && typeof value.items === "object" ? value.items : {},
      pinned: Array.isArray(value.pinned) ? value.pinned.filter(x => typeof x === "string") : [],
      popularity: value.popularity && typeof value.popularity === "object" ? value.popularity : {}
    } : empty();
  } catch { return empty(); }
}
function cleanText(v, max) { return typeof v === "string" ? v.trim().slice(0, max) : ""; }
function generated(name, isNew) {
  const n = cleanText(name, 80) || "ゲーム";
  return {
    title: n,
    catch: isNew ? "新しく登場したゲーム。今すぐプレイ！" : "ブラウザで気軽に楽しめるゲーム。",
    description: n + "を紹介。遊び方を試しながら、自分のペースで楽しもう。",
    genre: "ゲーム",
    tags: ["ブラウザゲーム", isNew ? "NEW" : "PICK UP"],
    features: ["すぐにプレイ可能", "自分のペースで楽しめる"],
    image: ""
  };
}
function validKey(key) { return typeof key === "string" && key.length <= 2048 && (/^s:https?:\/\//.test(key) || /^r:[a-zA-Z0-9_-]{1,100}$/.test(key)); }

export async function onRequest({ request, env }) {
  if (request.method === "OPTIONS") return options();
  if (request.method === "GET") {
    const data = await read(env);
    const plays = await getPlays(env);
    data.popularity = plays && typeof plays === "object" ? plays : {};
    return json(data);
  }
  if (request.method !== "POST") return error("Method not allowed", 405);
  if (!(await isAdmin(request, env))) return error("Unauthorized", 401);
  let body;
  try { body = await request.json(); } catch { return error("Invalid JSON"); }
  const data = await read(env);
  const action = cleanText(body.action, 24);
  if (action === "feature") {
    if (!validKey(body.key)) return error("Invalid key");
    const exists = body.key.startsWith("r:")
      ? (await getGames(env)).some(g => "r:" + g.id === body.key)
      : true;
    if (body.featured === true && exists) {
      data.pinned = data.pinned.filter(k => k !== body.key);
      if (data.pinned.length >= 10) return error("掲載できるのは10件までです");
      data.pinned.push(body.key);
    } else data.pinned = data.pinned.filter(k => k !== body.key);
  } else if (action === "reorder") {
    if (!Array.isArray(body.pinned) || body.pinned.length > 10 || body.pinned.some(k => !validKey(k))) return error("Invalid order");
    data.pinned = [...new Set(body.pinned)];
  } else if (action === "update" || action === "regenerate") {
    if (!validKey(body.key)) return error("Invalid key");
    const name = cleanText(body.name, 80);
    const rec = data.items[body.key] && typeof data.items[body.key] === "object" ? data.items[body.key] : {};
    if (action === "regenerate") {
      rec.auto = generated(name, false);
      rec.source = "template";
      rec.generatedAt = Date.now();
      rec.virtual = false;
      if (body.resetManual === true) rec.manual = {};
    } else {
      const fields = body.fields && typeof body.fields === "object" ? body.fields : {};
      const manual = {};
      for (const field of ["title", "catch", "description", "genre"]) {
        const max = field === "description" ? 400 : 100;
        const value = cleanText(fields[field], max);
        if (value) manual[field] = value;
      }
      for (const field of ["tags", "features"]) {
        const arr = Array.isArray(fields[field]) ? fields[field] : [];
        manual[field] = arr.filter(x => typeof x === "string").map(x => x.trim().slice(0, 80)).filter(Boolean).slice(0, 12);
      }
      const image = cleanText(fields.image, 1000);
      if (image && !/^https:\/\//i.test(image)) return error("Image must use https");
      if (image) manual.image = image;
      rec.manual = manual;
      if (!rec.auto) rec.auto = generated(name, false);
      rec.virtual = false;
    }
    data.items[body.key] = rec;
  } else if (action === "generate") {
    if (!Array.isArray(body.games) || body.games.length > 20) return error("Invalid games");
    for (const g of body.games) {
      if (!g || !validKey(g.key)) continue;
      const old = data.items[g.key];
      if (old && !old.virtual) continue;
      data.items[g.key] = {
        auto: generated(g.name, body.isNew === true),
        manual: old && old.manual ? old.manual : {},
        source: "template",
        generatedAt: Date.now(),
        virtual: false
      };
    }
  } else return error("Unknown action");
  await env.KV.put(KEY, JSON.stringify(data));
  return json({ ok: true, pinned: data.pinned });
}
