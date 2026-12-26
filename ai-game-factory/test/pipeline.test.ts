import { describe, expect, it } from "vitest";
import { runFactory } from "../src/pipeline.js";
import type { GameBrief, GameGenerator, GameTester } from "../src/types.js";
const brief: GameBrief = { title: "Tiny Puzzle", genre: "puzzle", description: "A tiny offline puzzle", controls: ["Arrow keys"], targetPlayMinutes: 2 };
const goodGame = { title: "Tiny Puzzle", description: "A tiny offline puzzle", controls: ["Arrow keys"], html: "<!doctype html><html><body><main>Ready</main></body></html>" };
describe("runFactory", () => {
  it("only returns ready_for_publish after every test passes", async () => {
    const generator: GameGenerator = { generate: async () => goodGame };
    const tester: GameTester = { test: async () => ({ passed: true, checks: [{ name: "loads", passed: true, detail: "loaded" }] }) };
    const result = await runFactory(brief, generator, tester);
    expect(result.status).toBe("ready_for_publish");
  });
  it("rejects a game that fails browser checks after bounded repairs", async () => {
    let calls = 0;
    const generator: GameGenerator = { generate: async () => { calls++; return goodGame; } };
    const tester: GameTester = { test: async () => ({ passed: false, checks: [{ name: "interaction", passed: false, detail: "button did not respond" }] }) };
    const result = await runFactory(brief, generator, tester, 1);
    expect(result.status).toBe("rejected");
    expect(calls).toBe(2);
  });
});