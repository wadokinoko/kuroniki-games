import type { GeneratedGame, PublishAdapter, TestReport } from "./types.js";
// Disabled until the exact production API contract and a scoped credential are verified.
export class DisabledPublishAdapter implements PublishAdapter {
  async publish(_game: GeneratedGame, _report: TestReport): Promise<{ id: string; url: string }> {
    throw new Error("Publishing is disabled: production integration has not been verified");
  }
}