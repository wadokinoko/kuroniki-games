import { describe, expect, it } from "vitest";
import { inspectGeneratedGame } from "../src/policy.js";
const base = {
  title: "Sample", description: "A simple puzzle", controls: ["Arrow keys"],
  html: "<!doctype html><html><body><button>Start</button></body></html>"
};
describe("inspectGeneratedGame", () => {
  it("accepts a self-contained HTML game", () => { expect(inspectGeneratedGame(base)).toEqual([]); });
  it("rejects dynamic code execution", () => {
    expect(inspectGeneratedGame({ ...base, html: base.html.replace("</body>", "<script>eval('1')</script></body>") })).toContain("dynamic-code");
  });
  it("rejects network access", () => {
    expect(inspectGeneratedGame({ ...base, html: base.html.replace("</body>", "<script>fetch('/x')</script></body>") })).toContain("network-fetch");
  });
  it("rejects oversized games", () => {
    expect(inspectGeneratedGame({ ...base, html: "x".repeat(1000001) })).toContain("html-too-large");
  });
});