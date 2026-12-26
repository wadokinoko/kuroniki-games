import { createRemoteJWKSet, jwtVerify } from "jose";
import type { VercelRequest } from "@vercel/node";

const JWKS = createRemoteJWKSet(new URL("https://token.actions.githubusercontent.com/.well-known/jwks"));
const EXPECTED_REPOSITORY = "wadokinoko/kuroniki-games";
const ALLOWED_REFS = new Set(["refs/heads/main", "refs/heads/ai-game-factory/bootstrap"]);

export async function authorizedGitHubAction(req: VercelRequest): Promise<boolean> {
  const raw = req.headers.authorization;
  const header = Array.isArray(raw) ? raw[0] : raw;
  const token = header?.replace(/^Bearer\\s+/i, "") ?? "";
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: "https://token.actions.githubusercontent.com",
      audience: "kuro-ai-game-factory"
    });
    return payload.repository === EXPECTED_REPOSITORY
      && ALLOWED_REFS.has(String(payload.ref ?? ""))
      && payload.workflow === "AI Game Factory checks"
      && ["schedule", "workflow_dispatch"].includes(String(payload.event_name ?? ""));
  } catch {
    return false;
  }
}
