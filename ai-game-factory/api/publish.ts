import type { VercelRequest, VercelResponse } from "@vercel/node";
import { authorizedGitHubAction } from "./_github-auth.js";
import { VercelBlobPublishAdapter } from "../src/vercel-blob-publisher.js";
import { inspectGeneratedGame } from "../src/policy.js";
import type { GeneratedGame, TestReport } from "../src/types.js";

export const config = { maxDuration: 60 };

function validPayload(value: unknown): value is { game: GeneratedGame; report: TestReport } {
  if (!value || typeof value !== "object") return false;
  const body = value as { game?: Partial<GeneratedGame>; report?: Partial<TestReport> };
  const game = body.game, report = body.report;
  return !!game && typeof game.title === "string" && typeof game.description === "string"
    && typeof game.html === "string" && game.html.length <= 1_000_000
    && Array.isArray(game.controls)
    && !!report && report.passed === true && Array.isArray(report.checks)
    && report.checks.length >= 3 && report.checks.length <= 20
    && report.checks.every(check => !!check && check.passed === true
      && typeof check.name === "string" && typeof check.detail === "string");
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  if (!(await authorizedGitHubAction(req))) return res.status(401).json({ error: "unauthorized" });
  if (!validPayload(req.body)) return res.status(400).json({ error: "invalid_or_unverified_game" });
  if (inspectGeneratedGame(req.body.game).length) return res.status(422).json({ error: "policy_rejected" });
  try {
    const published = await new VercelBlobPublishAdapter().publish(req.body.game, req.body.report);
    return res.status(200).json({ ok: true, ...published });
  } catch {
    return res.status(503).json({ error: "publish_failed" });
  }
}
