import type { RequestHandler } from "express";
import { unauthorized } from "../lib/errors";
import { verifyAccessToken } from "../lib/tokens";

declare module "express-serve-static-core" {
  interface Request {
    userId: string;
  }
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next(unauthorized());
  try {
    req.userId = verifyAccessToken(header.slice(7)).sub;
    next();
  } catch {
    next(unauthorized("Sesi berakhir. Silakan masuk lagi."));
  }
};
