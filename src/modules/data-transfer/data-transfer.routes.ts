import { Router } from "express";
import { requireAuth } from "../../middlewares/auth";

/** Fase 3 (lihat docs/PRD.md F7): impor/ekspor CSV & XLSX. Belum diimplementasikan. */
export const importRouter = Router();
export const exportRouter = Router();

const notImplemented = (_req: unknown, res: { status: (n: number) => { json: (b: unknown) => void } }) =>
  res.status(501).json({ error: { code: "NOT_IMPLEMENTED", message: "Fitur ini belum tersedia." } });

importRouter.use(requireAuth);
importRouter.post("/preview", notImplemented);
importRouter.post("/commit", notImplemented);
importRouter.delete("/:batchId", notImplemented);
exportRouter.use(requireAuth);
exportRouter.get("/transactions", notImplemented);
