import type { GameBrief, GameGenerator, GeneratedGame } from "./types.js";

type GatewayPayload = { choices?: Array<{ message?: { content?: string | null } }> };
type GamePayload = { title: string; description: string; html: string; controls: string[] };

function parseGamePayload(text: string): GamePayload {
  const cleaned = text.trim().replace(/^\`\`\`(?:json)?\s*/i, "").replace(/\s*\`\`\`$/, "");
  const parsed = JSON.parse(cleaned) as Partial<GamePayload>;
  if (typeof parsed.title !== "string" || typeof parsed.description !== "string" || typeof parsed.html !== "string") {
    throw new Error("AI Gateway returned an invalid game object");
  }
  return { title: parsed.title, description: parsed.description, html: parsed.html, controls: Array.isArray(parsed.controls) ? parsed.controls.map(String) : [] };
}

export class VercelGatewayGameGenerator implements GameGenerator {
  constructor(
    private readonly apiKey = process.env.AI_GATEWAY_API_KEY,
    private readonly model = process.env.AI_GENERATION_MODEL,
    private readonly endpoint = process.env.AI_GATEWAY_ENDPOINT || "https://ai-gateway.vercel.sh/v1/chat/completions",
    private readonly requestOidcToken = process.env.VERCEL_OIDC_TOKEN
  ) {}

  async generate(brief: GameBrief, repairContext?: string): Promise<GeneratedGame> {
    const credential = this.apiKey || this.requestOidcToken;
    if (!credential || !this.model) throw new Error("AI Gateway credentials or model are not configured");
    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: { Authorization: "Bearer " + credential, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.7,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You create original, complete, self-contained offline HTML5 games. Return only a JSON object with title, description, html, and controls. No external scripts, network requests, frames, plugins, or remote assets. The game must be playable immediately and include clear controls." },
          { role: "user", content: JSON.stringify({ brief, repairContext: repairContext ?? null }) }
        ]
      }),
      signal: AbortSignal.timeout(120000)
    });
    if (!response.ok) throw new Error("AI Gateway request failed with HTTP " + response.status);
    const payload = await response.json() as GatewayPayload;
    const content = payload.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) throw new Error("AI Gateway returned no game content");
    return parseGamePayload(content);
  }
}
