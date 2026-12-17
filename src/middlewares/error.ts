import type { ErrorRequestHandler, RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { MulterError } from "multer";
import { AppError } from "../lib/errors";

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Endpoint tidak ditemukan." } });
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof AppError) {
    return res
      .status(err.status)
      .json({ error: { code: err.code, message: err.message, details: err.details } });
  }
  if (err instanceof MulterError) {
    const big = err.code === "LIMIT_FILE_SIZE";
    return res.status(big ? 413 : 400).json({ error: { code: "UPLOAD_ERROR", message: big ? "Ukuran file maksimal 5 MB." : "Unggahan tidak valid." } });
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    return res
      .status(409)
      .json({ error: { code: "CONFLICT", message: "Data dengan nilai yang sama sudah ada." } });
  }
  (req as { log?: { error: (e: unknown) => void } }).log?.error(err);
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Terjadi kesalahan di server." } });
};
