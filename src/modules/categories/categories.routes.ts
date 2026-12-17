import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../../lib/async-handler";
import { notFound } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import { hexColor, idParam } from "../../lib/schemas";
import { requireAuth } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";

const createSchema = z.object({
  name: z.string().trim().min(1, "Nama kategori wajib diisi").max(60),
  type: z.enum(["INCOME", "EXPENSE"]),
  color: hexColor.optional(),
  icon: z.string().max(40).optional(),
});
const updateSchema = createSchema.omit({ type: true }).partial();

export const categoriesRouter = Router();
categoriesRouter.use(requireAuth);

categoriesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const type = req.query.type === "INCOME" || req.query.type === "EXPENSE" ? req.query.type : undefined;
    const data = await prisma.category.findMany({
      where: { userId: req.userId, archivedAt: null, ...(type ? { type } : {}) },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    });
    res.json({ data });
  }),
);

categoriesRouter.post(
  "/",
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const data = await prisma.category.create({ data: { ...req.body, userId: req.userId } });
    res.status(201).json({ data });
  }),
);

categoriesRouter.patch(
  "/:id",
  validate(idParam, "params"),
  validate(updateSchema),
  asyncHandler(async (req, res) => {
    const found = await prisma.category.findFirst({ where: { id: req.params.id, userId: req.userId } });
    if (!found) throw notFound("Kategori");
    res.json({ data: await prisma.category.update({ where: { id: found.id }, data: req.body }) });
  }),
);

categoriesRouter.delete(
  "/:id",
  validate(idParam, "params"),
  asyncHandler(async (req, res) => {
    const r = await prisma.category.updateMany({
      where: { id: req.params.id, userId: req.userId },
      data: { archivedAt: new Date() },
    });
    if (!r.count) throw notFound("Kategori");
    res.status(204).end();
  }),
);
