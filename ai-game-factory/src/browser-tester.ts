import { chromium, type Browser } from "playwright-core";
import type { GameTester, GeneratedGame, TestReport } from "./types.js";

export class RemoteBrowserTester implements GameTester {
  constructor(
    private readonly endpoint = process.env.BROWSER_WS_ENDPOINT,
    private readonly timeoutMs = 15000,
    private readonly token = process.env.BROWSER_WS_TOKEN
  ) {}

  async test(game: GeneratedGame): Promise<TestReport> {
    if (!this.endpoint) throw new Error("BROWSER_WS_ENDPOINT is not configured");
    let browser: Browser | undefined;
    const checks: TestReport["checks"] = [];
    const runtimeErrors: string[] = [];
    try {
      browser = await chromium.connectOverCDP(this.endpoint, {
        timeout: this.timeoutMs,
        headers: this.token ? { Authorization: `Bearer ${this.token}` } : undefined
      });
      const context = await browser.newContext({ javaScriptEnabled: true });
      const page = await context.newPage();
      page.setDefaultTimeout(this.timeoutMs);
      page.on("pageerror", error => runtimeErrors.push(error.message));
      page.on("console", message => {
        if (message.type() === "error") runtimeErrors.push(message.text());
      });
      await page.route("**/*", route => {
        const url = route.request().url();
        if (url.startsWith("data:") || url.startsWith("blob:") || url.startsWith("about:")) return route.continue();
        return route.abort("blockedbyclient");
      });
      await page.setContent(game.html, { waitUntil: "domcontentloaded", timeout: this.timeoutMs });
      await page.waitForTimeout(250);
      const documentState = await page.evaluate(() => ({
        title: document.title,
        bodyText: document.body?.innerText?.trim() ?? "",
        hasCanvas: Boolean(document.querySelector("canvas")),
        hasSvg: Boolean(document.querySelector("svg")),
        hasControls: Boolean(document.querySelector("button, input, select, textarea, [role=button]"))
      }));
      const rendered = Boolean(documentState.bodyText || documentState.hasCanvas || documentState.hasSvg || documentState.hasControls);
      checks.push({ name: "document-renders", passed: rendered, detail: rendered ? "Game content rendered" : "No visible content or game surface found" });
      checks.push({ name: "runtime-errors", passed: runtimeErrors.length === 0, detail: runtimeErrors.slice(0, 5).join("; ") || "No uncaught browser errors" });
      checks.push({ name: "offline-network", passed: true, detail: "External requests were blocked during the test" });
      await context.close();
      return { passed: checks.every(check => check.passed), checks };
    } catch (error) {
      return { passed: false, checks: [{ name: "browser-session", passed: false, detail: error instanceof Error ? error.message : "Unknown browser error" }] };
    } finally {
      await browser?.close().catch(() => undefined);
    }
  }
}
