import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { asyncHandler } from "../../lib/async-handler";
import { badRequest } from "../../lib/errors";
import { endOfMonth, parseMonth } from "../../lib/dates";
import { prisma } from "../../lib/prisma";
import { isoMonth, money } from "../../lib/schemas";
import { requireAuth } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";

const upsertSchema = z.object({ categoryId: z.string().min(1), month: isoMonth, limit: money });
const monthQuery = z.object({ month: isoMonth });

export const budgetsRouter = Router();
budgetsRouter.use(requireAuth);

budgetsRouter.get(
  "/",
  validate(monthQuery, "query"),
  asyncHandler(async (req, res) => {
    const start = parseMonth((req.query as { month: string }).month);
    const [budgets, spent] = await Promise.all([
      prisma.budget.findMany({
        where: { userId: req.userId, month: start },
        include: { category: { select: { id: true, name: true, color: true, icon: true } } },
      }),
      prisma.transaction.groupBy({
        by: ["categoryId"],
        where: {
          userId: req.userId, deletedAt: null, type: "EXPENSE",
          date: { gte: start, lte: endOfMonth(start) },
        },
        _sum: { amount: true },
      }),
    ]);
    const data = budgets.map((b) => {
      const used = new Prisma.Decimal(spent.find((s) => s.categoryId === b.categoryId)?._sum.amount ?? 0);
      const pct = b.limit.isZero() ? 0 : used.div(b.limit).times(100).toNumber();
      return {
        ...b,
        spent: used.toFixed(2),
        remaining: b.limit.minus(used).toFixed(2),
        percent: Math.round(pct),
        status: pct > 100 ? "OVER" : pct >= 80 ? "WARNING" : "SAFE",
      };
    });
    res.json({ data });
  }),
);

budgetsRouter.put(
  "/",
  validate(upsertSchema),
  asyncHandler(async (req, res) => {
    const { categoryId, month, limit } = req.body as z.infer<typeof upsertSchema>;
    const cat = await prisma.category.findFirst({ where: { id: categoryId, userId: req.userId, type: "EXPENSE" } });
    if (!cat) throw badRequest("Anggaran hanya untuk kategori pengeluaran milik Anda.");
    const m = parseMonth(month);
    const data = await prisma.budget.upsert({
      where: { userId_categoryId_month: { userId: req.userId, categoryId, month: m } },
      create: { userId: req.userId, categoryId, month: m, limit },
      update: { limit },
    });
    res.json({ data });
  }),
);

budgetsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.budget.deleteMany({ where: { id: String(req.params.id), userId: req.userId } });
    res.status(204).end();
  }),
);
