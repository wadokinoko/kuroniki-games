import type { FactoryResult, GameBrief, GameGenerator, GameTester } from "./types.js";
import { inspectGeneratedGame } from "./policy.js";

export async function runFactory(
  brief: GameBrief, generator: GameGenerator, tester: GameTester,
  maxRepairAttempts = Number(process.env.FACTORY_MAX_REPAIR_ATTEMPTS ?? 2)
): Promise<FactoryResult> {
  const requestedRetries = Number.isFinite(maxRepairAttempts) ? Math.floor(maxRepairAttempts) : 2;
  const retries = Math.max(0, Math.min(5, requestedRetries));
  let repairContext: string | undefined;
  for (let attempt = 0; attempt <= retries; attempt++) {
    let game;
    try { game = await generator.generate(brief, repairContext); }
    catch (error) {
      return { status: "rejected", reason: "generation-failed: " + (error instanceof Error ? error.message : "unknown"), attempts: attempt + 1 };
    }
    const policyProblems = inspectGeneratedGame(game);
    if (policyProblems.length) {
      repairContext = "Policy checks failed: " + policyProblems.join(", ") + ". Return a self-contained offline HTML game.";
      continue;
    }
    let report;
    try { report = await tester.test(game); }
    catch (error) {
      repairContext = "Browser test runner failed: " + (error instanceof Error ? error.message : "unknown");
      continue;
    }
    if (report.passed && report.checks.length > 0 && report.checks.every((check) => check.passed)) {
      return { status: "ready_for_publish", game, report, attempts: attempt + 1 };
    }
    repairContext = report.checks.filter((check) => !check.passed)
      .map((check) => check.name + ": " + check.detail).join("\n");
  }
  return { status: "rejected", reason: repairContext || "quality-gate-failed", attempts: retries + 1 };
}
