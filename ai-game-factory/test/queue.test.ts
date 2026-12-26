import { describe, expect, it } from "vitest";
import { drainFactoryQueue, type FactoryJob, type JobStore } from "../src/queue.js";
import type { GameGenerator, GameTester, PublishAdapter } from "../src/types.js";

describe("drainFactoryQueue", () => {
  it("publishes only jobs that pass the factory gate", async () => {
    const jobs: FactoryJob[] = [{ id: "1", brief: { title: "T", genre: "puzzle", description: "D", controls: [], targetPlayMinutes: 1 } }];
    const completed: unknown[] = [];
    const store: JobStore = {
      claimNext: async () => jobs.shift() ?? null,
      complete: async (_id, result) => { completed.push(result); },
      fail: async () => { throw new Error("unexpected failure"); }
    };
    const generator: GameGenerator = { generate: async () => ({ title: "T", description: "D", controls: [], html: "<!doctype html><html><body>OK</body></html>" }) };
    const tester: GameTester = { test: async () => ({ passed: true, checks: [{ name: "render", passed: true, detail: "ok" }] }) };
    const publisher: PublishAdapter = { publish: async () => ({ id: "g1", url: "https://example.invalid/g1" }) };
    const result = await drainFactoryQueue(store, generator, tester, publisher);
    expect(result).toEqual({ processed: 1, published: 1, rejected: 0 });
    expect(completed).toHaveLength(1);
  });
});
