import type { GeneratedGame } from "./types.js";
const MAX_HTML_BYTES = 1_000_000;
const BLOCKED_PATTERNS: Array<[string, RegExp]> = [
  ["dynamic-code", /\beval\s*\(|new\s+Function\s*\(/i],
  ["network-fetch", /\b(fetch|XMLHttpRequest|WebSocket|EventSource)\b/i],
  ["top-navigation", /top\s*\.\s*location|window\s*\.\s*open/i],
  ["external-script", /<script\b[^>]*\bsrc\s*=/i],
  ["nested-frame-or-plugin", /<\s*(iframe|object|embed)\b/i]
];
export function inspectGeneratedGame(game: GeneratedGame): string[] {
  const problems: string[] = [];
  const html = game.html ?? "";
  if (!html.trim()) problems.push("empty-html");
  if (new TextEncoder().encode(html).byteLength > MAX_HTML_BYTES) problems.push("html-too-large");
  if (!/<!doctype\s+html|<html\b/i.test(html)) problems.push("not-a-document");
  for (const [name, pattern] of BLOCKED_PATTERNS) if (pattern.test(html)) problems.push(name);
  if (!game.title?.trim()) problems.push("missing-title");
  if (!game.description?.trim()) problems.push("missing-description");
  return problems;
}
export const GAME_IFRAME_SANDBOX = "allow-scripts";