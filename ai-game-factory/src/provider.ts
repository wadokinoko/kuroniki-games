import type { GameBrief, GameGenerator, GeneratedGame } from "./types.js";
type ProviderResponse = { title: string; description: string; html: string; controls: string[] };
export class HttpGameGenerator implements GameGenerator {
  constructor(
    private readonly endpoint = process.env.AI_GENERATION_ENDPOINT,
    private readonly apiKey = process.env.AI_GENERATION_API_KEY,
    private readonly model = process.env.AI_GENERATION_MODEL
  ) {}
  async generate(brief: GameBrief, repairContext?: string): Promise<GeneratedGame> {
    if (!this.endpoint || !this.apiKey || !this.model) throw new Error("AI provider is not configured");
    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + this.apiKey },
      body: JSON.stringify({
        model: this.model,
        task: "Generate a complete, self-contained, offline HTML5 game. Return JSON only.",
        brief, repairContext: repairContext ?? null,
        outputSchema: { title: "string", description: "string", html: "complete HTML document string", controls: ["string"] }
      }),
      signal: AbortSignal.timeout(90000)
    });
    if (!response.ok) throw new Error("provider-http-" + response.status);
    const payload = await response.json() as ProviderResponse;
    if (typeof payload.html !== "string" || typeof payload.title !== "string") throw new Error("provider returned an invalid game payload");
    return {
      title: payload.title, description: String(payload.description ?? ""), html: payload.html,
      controls: Array.isArray(payload.controls) ? payload.controls.map(String) : []
    };
  }
}