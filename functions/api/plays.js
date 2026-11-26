import { json, error, options, getPlays } from "../_lib.js";

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === "OPTIONS") return options();

  if (request.method !== "GET") {
    return error("Method not allowed", 405);
  }

  const plays = await getPlays(env);
  return json(plays);
}
