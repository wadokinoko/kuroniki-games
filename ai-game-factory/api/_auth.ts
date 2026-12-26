import { timingSafeEqual } from "node:crypto";
import type { VercelRequest } from "@vercel/node";

export function authorized(req: VercelRequest): boolean {
  const expected = process.env.FACTORY_CONTROL_TOKEN;
  const supplied = req.headers.authorization?.replace(/^Bearer\s+/i, "") ?? "";
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}
