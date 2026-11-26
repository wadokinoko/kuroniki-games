import {
  json,
  error,
  options,
  isAdmin,
  getGames,
  saveGames,
  genId,
} from "../_lib.js";

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === "OPTIONS") return options();

  // GET /api/games
  if (request.method === "GET") {
    const list = await getGames(env);
    return json(list);
  }

  // POST /api/games  (要認証)
  if (request.method === "POST") {
    if (!(await isAdmin(request, env))) {
      return error("Unauthorized", 401);
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return error("Invalid JSON");
    }
    const name = (body.name || "").trim();
    const url = (body.url || "").trim();
    if (!name || !/^https?:\/\//i.test(url)) {
      return error("name と https:// から始まる URL が必要です");
    }
    const list = await getGames(env);
    const game = {
      id: genId(),
      name,
      url,
      created: Date.now(),
    };
    list.push(game);
    await saveGames(env, list);
    return json(game, 201);
  }

  return error("Method not allowed", 405);
}
