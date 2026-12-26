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
  const checks = {
    aiModel: Boolean(process.env.AI_GENERATION_MODEL),
    aiGatewayApiKey: Boolean(process.env.AI_GATEWAY_API_KEY),
    vercelOidc: oidc,
    factoryQueueUrl: Boolean(process.env.FACTORY_QUEUE_URL),
    factoryQueueToken: Boolean(process.env.FACTORY_QUEUE_TOKEN),
    browserEndpoint: Boolean(process.env.BROWSER_WS_ENDPOINT),
    browserToken: Boolean(process.env.BROWSER_WS_TOKEN),
    blobToken: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    controlToken: Boolean(process.env.FACTORY_CONTROL_TOKEN)
  };
  return res.status(200).json({ ok: Object.entries(checks).filter(([key]) => key !== "aiGatewayApiKey").every(([, value]) => value), checks });
}
