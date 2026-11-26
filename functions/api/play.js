import { json, error, options, getPlays, savePlays } from "../_lib.js";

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

  const url = (body.url || "").trim();
  if (!url || !/^https?:\/\//i.test(url)) {
    return error("valid url required");
  }

  const plays = await getPlays(env);
  plays[url] = (plays[url] || 0) + 1;
  await savePlays(env, plays);

  return json({ url, plays: plays[url] });
}
