import { randomUUID } from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { authorized } from "./_auth.js";
import { CloudflareD1JobStore } from "../src/cloudflare-d1-job-store.js";
import type { GameBrief } from "../src/types.js";

function validBrief(value: unknown): value is GameBrief {
  if (!value || typeof value !== "object") return false;
  const brief = value as Partial<GameBrief>;
  return typeof brief.title === "string" && brief.title.trim().length > 0 &&
    typeof brief.genre === "string" && brief.genre.trim().length > 0 &&
    typeof brief.description === "string" && brief.description.trim().length > 0 &&
    Array.isArray(brief.controls) && brief.controls.length <= 20 && brief.controls.every(x => typeof x === "string" && x.length <= 120) &&
    typeof brief.targetPlayMinutes === "number" && brief.targetPlayMinutes >= 1 && brief.targetPlayMinutes <= 30;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  if (!(await authorized(req))) return res.status(401).json({ error: "unauthorized" });
  const brief = req.body?.brief;
  if (!validBrief(brief)) return res.status(400).json({ error: "invalid_game_brief" });
  const id = randomUUID();
  try {
    await new CloudflareD1JobStore().enqueue({ id, brief });
    return res.status(202).json({ ok: true, jobId: id, status: "queued" });
  } catch {
    return res.status(503).json({ error: "queue_unavailable" });
  }
}
