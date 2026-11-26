import {
  json,
  error,
  options,
  isAdmin,
  getGames,
  saveGames,
} from "../../_lib.js";

export async function onRequest(context) {
  const { request, env, params } = context;

  if (request.method === "OPTIONS") return options();

  // DELETE /api/games/:id
  if (request.method === "DELETE") {
    if (!(await isAdmin(request, env))) {
      return error("Unauthorized", 401);
    }
    const id = params.id;
    if (!id) return error("id required");

    const list = await getGames(env);
    const next = list.filter((g) => g.id !== id);
    if (next.length === list.length) {
      return error("Not found", 404);
    }
    await saveGames(env, next);
    return json({ ok: true });
  }

  return error("Method not allowed", 405);
}
