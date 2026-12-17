import type { RequestHandler } from "express";
import type { ZodTypeAny, z } from "zod";
import { AppError } from "../lib/errors";

type Source = "body" | "query" | "params";

export const validate =
  <T extends ZodTypeAny>(schema: T, source: Source = "body"): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(
        new AppError(
          422,
          "VALIDATION_ERROR",
          "Data yang dikirim belum valid.",
          result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
        ),
      );
    }
    if (source === "query") {
      Object.defineProperty(req, "query", { value: result.data, writable: true, configurable: true });
    } else {
      (req as unknown as Record<string, unknown>)[source] = result.data;
    }
    next();
  };

export type Infer<T extends ZodTypeAny> = z.infer<T>;
