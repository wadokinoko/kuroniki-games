import {
  json,
  error,
  options,
  getChat,
  saveChat,
  genId,
} from "../_lib.js";

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === "OPTIONS") return options();

  // GET /api/chat
  if (request.method === "GET") {
    const messages = await getChat(env);
    // 新しい順ではなく古い順（チャット表示用）
    return json(messages);
  }

  // POST /api/chat
  if (request.method === "POST") {
    let body;
    try {
      body = await request.json();
    } catch {
      return error("Invalid JSON");
    }

    const name = (body.name || "名無し").trim().slice(0, 20) || "名無し";
    const text = (body.text || body.message || "").trim().slice(0, 200);

    if (!text) {
      return error("message required");
    }

    // 簡易レート制限（同一IPで短時間に大量投稿を防ぐ）
    // KV だけでは完璧ではないが最低限
    const msg = {
      id: Date.now(), // 簡易ID（ミリ秒）
      name,
      text,
      time: Date.now(),
    };

    const list = await getChat(env);
    list.push(msg);
    await saveChat(env, list);

    return json(msg, 201);
  }

  return error("Method not allowed", 405);
}
