import { put } from "@vercel/blob";
import type { GeneratedGame, PublishAdapter, TestReport } from "./types.js";

function safeSlug(value: string): string {
  const slug = value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
  return slug || "generated-game";
}

function isolateHtml(html: string): string {
  const csp = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' blob:; style-src \'unsafe-inline\'; img-src data: blob:; font-src data:; media-src data: blob:; worker-src blob:; connect-src \'none\'; object-src \'none\'; frame-src \'none\'; form-action \'none\'; base-uri \'none\'">';
  if (/<head\b[^>]*>/i.test(html)) return html.replace(/<head\b[^>]*>/i, match => match + csp);
  if (/<html\b[^>]*>/i.test(html)) return html.replace(/<html\b[^>]*>/i, match => match + "<head>" + csp + "</head>");
  return "<!doctype html><html><head>" + csp + "</head><body>" + html + "</body></html>";
}

export class VercelBlobPublishAdapter implements PublishAdapter {
  async publish(game: GeneratedGame, report: TestReport): Promise<{ id: string; url: string }> {
    if (!report.passed || report.checks.length === 0 || !report.checks.every(check => check.passed)) {
      throw new Error("refusing-to-publish-unverified-game");
    }
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (!token) throw new Error("Vercel Blob token is not configured");
    const result = await put("games/" + safeSlug(game.title) + ".html", isolateHtml(game.html), {
      access: "public",
      addRandomSuffix: true,
      contentType: "text/html; charset=utf-8",
      token,
      cacheControlMaxAge: 60 * 60 * 24 * 365
    });
    return { id: result.pathname, url: result.url };
  }
}
