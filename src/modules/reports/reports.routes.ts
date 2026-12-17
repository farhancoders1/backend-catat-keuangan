import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { asyncHandler } from "../../lib/async-handler";
import { parseDate } from "../../lib/dates";
import { prisma } from "../../lib/prisma";
import { isoDate } from "../../lib/schemas";
import { requireAuth } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";

const range = z.object({ from: isoDate, to: isoDate });
const byCategoryQuery = range.extend({ type: z.enum(["INCOME", "EXPENSE"]).default("EXPENSE") });
const trendQuery = range.extend({ interval: z.enum(["day", "month"]).default("day") });

export const reportsRouter = Router();
reportsRouter.use(requireAuth);

reportsRouter.get(
  "/summary",
  validate(range, "query"),
  asyncHandler(async (req, res) => {
    const q = req.query as unknown as z.infer<typeof range>;
    const rows = await prisma.transaction.groupBy({
      by: ["type"],
      where: { userId: req.userId, deletedAt: null, date: { gte: parseDate(q.from), lte: parseDate(q.to) } },
      _sum: { amount: true },
      _count: true,
    });
    const get = (t: string) => new Prisma.Decimal(rows.find((r) => r.type === t)?._sum.amount ?? 0);
    const income = get("INCOME");
    const expense = get("EXPENSE");
    // Transfer tidak dihitung sebagai pemasukan/pengeluaran.
    res.json({
      data: {
        income: income.toFixed(2),
        expense: expense.toFixed(2),
        net: income.minus(expense).toFixed(2),
        transactionCount: rows.reduce((n, r) => n + (r.type === "TRANSFER" ? 0 : r._count), 0),
      },
    });
  }),
);

reportsRouter.get(
  "/by-category",
  validate(byCategoryQuery, "query"),
  asyncHandler(async (req, res) => {
    const q = req.query as unknown as z.infer<typeof byCategoryQuery>;
    const rows = await prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        userId: req.userId, deletedAt: null, type: q.type,
        date: { gte: parseDate(q.from), lte: parseDate(q.to) },
      },
      _sum: { amount: true },
      _count: true,
    });
    const cats = await prisma.category.findMany({ where: { userId: req.userId } });
    const total = rows.reduce((s, r) => s.plus(r._sum.amount ?? 0), new Prisma.Decimal(0));
    const data = rows
      .map((r) => {
        const c = cats.find((x) => x.id === r.categoryId);
        const amount = new Prisma.Decimal(r._sum.amount ?? 0);
        return {
          categoryId: r.categoryId,
          name: c?.name ?? "Tanpa kategori",
          color: c?.color ?? "#64748B",
          icon: c?.icon ?? null,
          amount: amount.toFixed(2),
          count: r._count,
          percent: total.isZero() ? 0 : Math.round(amount.div(total).times(1000).toNumber()) / 10,
        };
      })
      .sort((a, b) => Number(b.amount) - Number(a.amount));
    res.json({ data, meta: { total: total.toFixed(2) } });
  }),
);

reportsRouter.get(
  "/trend",
  validate(trendQuery, "query"),
  asyncHandler(async (req, res) => {
    const q = req.query as unknown as z.infer<typeof trendQuery>;
    const unit = Prisma.raw(q.interval === "month" ? "'month'" : "'day'");
    const rows = await prisma.$queryRaw<{ bucket: string; type: string; total: Prisma.Decimal }[]>(Prisma.sql`
      SELECT to_char(date_trunc(${unit}, "date"::timestamp), 'YYYY-MM-DD') AS bucket, "type"::text AS type, SUM("amount") AS total
      FROM "Transaction"
      WHERE "userId" = ${req.userId} AND "deletedAt" IS NULL AND "type" IN ('INCOME','EXPENSE')
        AND "date" BETWEEN ${q.from}::date AND ${q.to}::date
      GROUP BY 1, 2 ORDER BY 1`);
    const map = new Map<string, { date: string; income: string; expense: string }>();
    for (const r of rows) {
      const key = r.bucket;
      const e = map.get(key) ?? { date: key, income: "0.00", expense: "0.00" };
      if (r.type === "INCOME") e.income = new Prisma.Decimal(r.total).toFixed(2);
      else e.expense = new Prisma.Decimal(r.total).toFixed(2);
      map.set(key, e);
    }
    res.json({ data: [...map.values()] });
  }),
);
