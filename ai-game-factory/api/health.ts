import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getVercelOidcToken } from "@vercel/oidc";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") return res.status(405).json({ error: "method_not_allowed" });
  let oidc = false;
  try {
    const token = await getVercelOidcToken();
    oidc = typeof token === "string" && token.length > 0;
  } catch {
    oidc = false;
  }
  return res.status(200).json({
    ok: true,
    checks: {
      aiModel: Boolean(process.env.AI_GENERATION_MODEL),
      aiGatewayApiKey: Boolean(process.env.AI_GATEWAY_API_KEY),
      vercelOidc: oidc,
      blobToken: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      githubOidcVerifier: true
    }
  });
}
