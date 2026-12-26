import type { VercelRequest } from "@vercel/node";
import { importJWK, jwtVerify } from "jose";

const ISSUER = "kuro-ai-game-factory-scheduler";
const AUDIENCE = "kuro-ai-game-factory";

export async function authorized(req: VercelRequest): Promise<boolean> {
  const authorization = req.headers.authorization;
  const headerValue = Array.isArray(authorization) ? authorization[0] : authorization;
  const token = headerValue?.replace(/^Bearer\\s+/i, "") ?? "";
  const configuredKey = process.env.FACTORY_PUBLIC_KEY;
  if (!token || !configuredKey) return false;

  try {
    const publicJwk = JSON.parse(configuredKey);
    const key = await importJWK(publicJwk, "ES256");
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["ES256"],
      issuer: ISSUER,
      audience: AUDIENCE,
      maxTokenAge: "5m",
      clockTolerance: 30
    });
    return payload.sub === "hourly-cron";
  } catch {
    return false;
  }
}
