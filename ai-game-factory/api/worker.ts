import type { VercelRequest, VercelResponse } from "@vercel/node";
import { authorized } from "./_auth.js";
import { runFactoryBatch } from "../src/run-worker.js";

export const config = { maxDuration: 60 };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  if (!authorized(req)) return res.status(401).json({ error: "unauthorized" });
  try {
    const oidcHeader = req.headers["x-vercel-oidc-token"];
    const gatewayToken = Array.isArray(oidcHeader) ? oidcHeader[0] : oidcHeader;
    const result = await runFactoryBatch({ concurrency: 1, maxJobs: 1, gatewayToken });
    return res.status(200).json({ ok: true, ...result });
  } catch {
    return res.status(503).json({ error: "factory_worker_failed" });
  }
}
