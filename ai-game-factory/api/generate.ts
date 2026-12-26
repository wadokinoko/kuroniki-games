import type { VercelRequest, VercelResponse } from "@vercel/node";
import { authorizedGitHubAction } from "./_github-auth.js";
import { VercelGatewayGameGenerator } from "../src/gateway-provider.js";
import { inspectGeneratedGame } from "../src/policy.js";
import type { GameBrief } from "../src/types.js";

export const config = { maxDuration: 300 };

function validBrief(value: unknown): value is GameBrief {
  if (!value || typeof value !== "object") return false;
  const brief = value as Partial<GameBrief>;
  return typeof brief.title === "string" && brief.title.length <= 100
    && typeof brief.genre === "string" && brief.genre.length <= 60
    && typeof brief.description === "string" && brief.description.length <= 2000
    && Array.isArray(brief.controls) && brief.controls.length <= 12
    && brief.controls.every(item => typeof item === "string" && item.length <= 80)
    && Number.isFinite(brief.targetPlayMinutes)
    && Number(brief.targetPlayMinutes) >= 1 && Number(brief.targetPlayMinutes) <= 30;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  if (!(await authorizedGitHubAction(req))) return res.status(401).json({ error: "unauthorized" });
  const body = req.body as { brief?: unknown; repairContext?: unknown } | undefined;
  if (!validBrief(body?.brief)) return res.status(400).json({ error: "invalid_brief" });
  const repairContext = typeof body?.repairContext === "string" ? body.repairContext.slice(0, 6000) : undefined;
  try {
    const game = await new VercelGatewayGameGenerator().generate(body.brief, repairContext);
    const problems = inspectGeneratedGame(game);
    if (problems.length) return res.status(422).json({ error: "policy_rejected", problems });
    return res.status(200).json({ ok: true, game });
  } catch {
    return res.status(503).json({ error: "generation_failed" });
  }
}
