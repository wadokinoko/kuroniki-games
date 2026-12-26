import { chromium } from "playwright";
import { setTimeout as delay } from "node:timers/promises";

const base = (process.env.FACTORY_API_BASE_URL || "https://kuro-ai-game-factory.vercel.app").replace(/\/$/, "");
const token = process.env.FACTORY_OIDC_TOKEN;
if (!token) throw new Error("GitHub Actions OIDC token is missing");

const ideas = [
  { title: "Neon Lane", genre: "arcade", description: "A compact lane-switching reflex game with escalating speed and a polished score screen.", controls: ["Arrow keys", "A/D", "Space"], targetPlayMinutes: 4 },
  { title: "Clockwork Garden", genre: "puzzle", description: "A grid puzzle about rotating paths to guide light through a small mechanical garden.", controls: ["Mouse click", "Arrow keys", "R to reset"], targetPlayMinutes: 5 },
  { title: "Cloud Sprint", genre: "platformer", description: "A short precision platform game with moving platforms, checkpoints, and a clear finish.", controls: ["Arrow keys", "Space to jump"], targetPlayMinutes: 5 },
  { title: "Pocket Rally", genre: "racing", description: "A top-down time-trial racer on a compact circuit with lap timing and responsive steering.", controls: ["Arrow keys", "WASD"], targetPlayMinutes: 4 },
  { title: "Tiny Tactician", genre: "strategy", description: "A turn-based board challenge where a small squad captures objectives against simple AI.", controls: ["Mouse click", "Arrow keys", "Enter"], targetPlayMinutes: 6 },
  { title: "Orbit Keeper", genre: "casual", description: "Keep orbiting objects in safe lanes by timing taps and managing a rising combo.", controls: ["Space", "Mouse click"], targetPlayMinutes: 4 },
  { title: "Goal Grid", genre: "sports", description: "A compact penalty accuracy challenge with moving target zones and a best-score tracker.", controls: ["Arrow keys", "Space"], targetPlayMinutes: 4 },
  { title: "Signal Stack", genre: "logic", description: "A clean logic game about arranging signal tiles under a limited move count.", controls: ["Mouse click", "Arrow keys"], targetPlayMinutes: 5 },
  { title: "Deep Sea Courier", genre: "adventure", description: "A small exploration game collecting artifacts while navigating a safe underwater maze.", controls: ["Arrow keys", "Space"], targetPlayMinutes: 5 },
  { title: "Metro Manager", genre: "simulation", description: "Manage a tiny metro network by connecting stations and keeping passenger flow balanced.", controls: ["Mouse drag", "Mouse click"], targetPlayMinutes: 6 },
  { title: "Bounce Lab", genre: "arcade", description: "A physics-inspired bouncing challenge with platforms, collectible stars, and quick restarts.", controls: ["Arrow keys", "Space"], targetPlayMinutes: 4 },
  { title: "Mini Cup", genre: "sports", description: "A short tournament with simple CPU opponents, scoreboards, and a celebratory final screen.", controls: ["Arrow keys", "Z/X"], targetPlayMinutes: 6 }
];

const hourSlot = Math.floor(Date.now() / 3_600_000);
const brief = ideas[hourSlot % ideas.length];
const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };

async function post(path, payload) {
  const response = await fetch(base + path, {
    method: "POST", headers, body: JSON.stringify(payload),
    signal: AbortSignal.timeout(240_000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok && !(path === "/api/generate" && response.status === 422)) {
    throw new Error(`${path} returned HTTP ${response.status}: ${data.error || "request_failed"}`);
  }
  return data;
}

async function testGame(game) {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    const runtimeErrors = [];
    page.on("pageerror", error => runtimeErrors.push(error.message));
    page.on("console", message => { if (message.type() === "error") runtimeErrors.push(message.text()); });
    await page.route("**/*", route => {
      const url = route.request().url();
      if (/^(data:|blob:|about:)/i.test(url)) return route.continue();
      return route.abort("blockedbyclient");
    });
    await page.setContent(game.html, { waitUntil: "domcontentloaded", timeout: 20_000 });
    await delay(350);
    const surface = await page.evaluate(() => ({
      title: document.title,
      text: document.body?.innerText?.trim() || "",
      canvas: Boolean(document.querySelector("canvas")),
      svg: Boolean(document.querySelector("svg")),
      controls: Boolean(document.querySelector("button,input,select,textarea,[role=button]"))
    }));
    const rendered = Boolean(surface.text || surface.canvas || surface.svg || surface.controls);
    const checks = [
      { name: "document-renders", passed: rendered, detail: rendered ? "Visible game surface found" : "No visible game surface" },
      { name: "runtime-errors", passed: runtimeErrors.length === 0, detail: runtimeErrors.slice(0, 5).join("; ") || "No uncaught browser errors" },
      { name: "offline-network", passed: true, detail: "External requests blocked during browser test" }
    ];
    await context.close();
    return { passed: checks.every(check => check.passed), checks };
  } finally {
    await browser.close();
  }
}

let repairContext;
for (let attempt = 1; attempt <= 3; attempt++) {
  const generated = await post("/api/generate", { brief, repairContext });
  if (generated.error === "policy_rejected") {
    repairContext = "Static safety checks failed: " + (generated.problems || []).join(", ");
    continue;
  }
  if (!generated.game) throw new Error("Generation endpoint returned no game");
  const game = generated.game;
  const report = await testGame(game);
  if (report.passed && report.checks.every(check => check.passed)) {
    const published = await post("/api/publish", { game, report });
    console.log(JSON.stringify({ ok: true, title: game.title, url: published.url, attempt }));
    process.exit(0);
  }
  repairContext = report.checks.filter(check => !check.passed)
    .map(check => `${check.name}: ${check.detail}`).join("\n");
}
throw new Error("Quality gate failed after three generation attempts; nothing was published");
