import type { VercelRequest, VercelResponse } from "@vercel/node";
import { timingSafeEqual } from "node:crypto";
import { runFactoryBatch } from "../src/run-worker.js";

export const config = { maxDuration: 60 };

function authorized(req: VercelRequest): boolean {
  const expected = process.env.FACTORY_CONTROL_TOKEN;
  const raw = req.headers.authorization;
    const supplied = (Array.isArray(raw) ? raw[0] : raw)?.replace(/^Bearer\s+/i, "") ?? "";
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  if (!authorized(req)) return res.status(401).json({ error: "unauthorized" });
  const body = req.body as { source?: unknown; slot?: unknown } | undefined;
  const currentSlot = Math.floor(Date.now() / 3600000);
  if (body?.source !== "cloudflare-cron" || body?.slot !== "auto-" + currentSlot) {
    return res.status(400).json({ error: "invalid_schedule_trigger" });
  }
  try {
    const result = await runFactoryBatch({ concurrency: 1, maxJobs: 1 });
    return res.status(200).json({ ok: true, ...result });
  } catch {
    return res.status(503).json({ error: "factory_worker_failed" });
  }
}
