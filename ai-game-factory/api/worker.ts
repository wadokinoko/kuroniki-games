import type { VercelRequest, VercelResponse } from "@vercel/node";
import { runFactoryBatch } from "../src/run-worker.js";

export const config = { maxDuration: 60 };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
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
