import { timingSafeEqual } from "node:crypto";
import type { VercelRequest } from "@vercel/node";

export function authorized(req: VercelRequest): boolean {
  const expected = process.env.FACTORY_CONTROL_TOKEN;
  const authorization = req.headers.authorization;
  const headerValue = Array.isArray(authorization) ? authorization[0] : authorization;
  const supplied = headerValue?.replace(/^Bearer\\s+/i, "") ?? "";
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}
