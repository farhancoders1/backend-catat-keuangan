import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { asyncHandler } from "../../lib/async-handler";
import { AppError, badRequest, notFound } from "../../lib/errors";
import { parseDate } from "../../lib/dates";
import { prisma } from "../../lib/prisma";
import { idParam, isoDate, money } from "../../lib/schemas";
import { requireAuth } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";

const baseSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE", "TRANSFER"]),
  amount: money,
  date: isoDate,
  note: z.string().trim().max(500).optional().nullable(),
  walletId: z.string().min(1),
  toWalletId: z.string().min(1).optional().nullable(),
  categoryId: z.string().min(1).optional().nullable(),
});

const createSchema = baseSchema.superRefine((v, ctx) => {
  if (v.type === "TRANSFER") {
    if (!v.toWalletId) ctx.addIssue({ code: "custom", path: ["toWalletId"], message: "Dompet tujuan wajib diisi" });
    if (v.toWalletId && v.toWalletId === v.walletId)
      ctx.addIssue({ code: "custom", path: ["toWalletId"], message: "Dompet tujuan harus berbeda" });
  } else if (!v.categoryId) {
    ctx.addIssue({ code: "custom", path: ["categoryId"], message: "Kategori wajib diisi" });
  }
});

const updateSchema = baseSchema.partial();

const listQuery = z.object({
  from: isoDate.optional(),
  to: isoDate.optional(),
  type: z.enum(["INCOME", "EXPENSE", "TRANSFER"]).optional(),
  categoryId: z.string().optional(),
  walletId: z.string().optional(),
  q: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(["date_desc", "date_asc", "amount_desc", "amount_asc"]).default("date_desc"),
});

const ORDER: Record<string, Prisma.TransactionOrderByWithRelationInput[]> = {
  date_desc: [{ date: "desc" }, { createdAt: "desc" }],
  date_asc: [{ date: "asc" }, { createdAt: "asc" }],
  amount_desc: [{ amount: "desc" }],
  amount_asc: [{ amount: "asc" }],
};

const include = {
  category: { select: { id: true, name: true, color: true, icon: true, type: true } },
  wallet: { select: { id: true, name: true } },
  toWallet: { select: { id: true, name: true } },
} satisfies Prisma.TransactionInclude;

/** Pastikan dompet & kategori milik user dan tipenya cocok. */
async function assertRefs(
  userId: string,
  t: { type: string; walletId: string; toWalletId?: string | null; categoryId?: string | null },
) {
  const ids = [t.walletId, ...(t.type === "TRANSFER" && t.toWalletId ? [t.toWalletId] : [])];
  const wallets = await prisma.wallet.count({ where: { id: { in: ids }, userId, archivedAt: null } });
  if (wallets !== new Set(ids).size) throw badRequest("Dompet tidak valid.");
  if (t.type !== "TRANSFER" && t.categoryId) {
    const cat = await prisma.category.findFirst({ where: { id: t.categoryId, userId, archivedAt: null } });
    if (!cat) throw badRequest("Kategori tidak valid.");
    if (cat.type !== t.type) throw new AppError(422, "VALIDATION_ERROR", "Kategori tidak sesuai tipe transaksi.");
  }
}

export const transactionsRouter = Router();
transactionsRouter.use(requireAuth);

transactionsRouter.get(
  "/",
  validate(listQuery, "query"),
  asyncHandler(async (req, res) => {
    const q = req.query as unknown as z.infer<typeof listQuery>;
    const where: Prisma.TransactionWhereInput = {
      userId: req.userId,
      deletedAt: null,
      ...(q.type && { type: q.type }),
      ...(q.categoryId && { categoryId: q.categoryId }),
      ...(q.walletId && { OR: [{ walletId: q.walletId }, { toWalletId: q.walletId }] }),
      ...((q.from || q.to) && {
        date: { ...(q.from && { gte: parseDate(q.from) }), ...(q.to && { lte: parseDate(q.to) }) },
      }),
      ...(q.q && { note: { contains: q.q, mode: "insensitive" } }),
    };
    const [total, data] = await Promise.all([
      prisma.transaction.count({ where }),
      prisma.transaction.findMany({
        where,
        include,
        orderBy: ORDER[q.sort],
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
    ]);
    res.json({ data, meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) } });
  }),
);

transactionsRouter.post(
  "/",
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const b = req.body as z.infer<typeof createSchema>;
    await assertRefs(req.userId, b);
    const data = await prisma.transaction.create({
      data: {
        userId: req.userId,
        type: b.type,
        amount: b.amount,
        date: parseDate(b.date),
        note: b.note ?? null,
        walletId: b.walletId,
        toWalletId: b.type === "TRANSFER" ? b.toWalletId : null,
        categoryId: b.type === "TRANSFER" ? null : b.categoryId,
      },
      include,
    });
    res.status(201).json({ data });
  }),
);

transactionsRouter.get(
  "/:id",
  validate(idParam, "params"),
  asyncHandler(async (req, res) => {
    const data = await prisma.transaction.findFirst({
      where: { id: req.params.id, userId: req.userId, deletedAt: null },
      include,
    });
    if (!data) throw notFound("Transaksi");
    res.json({ data });
  }),
);

transactionsRouter.patch(
  "/:id",
  validate(idParam, "params"),
  validate(updateSchema),
  asyncHandler(async (req, res) => {
    const cur = await prisma.transaction.findFirst({
      where: { id: req.params.id, userId: req.userId, deletedAt: null },
    });
    if (!cur) throw notFound("Transaksi");
    const b = req.body as z.infer<typeof updateSchema>;
    const merged = {
      type: b.type ?? cur.type,
      walletId: b.walletId ?? cur.walletId,
      toWalletId: b.toWalletId !== undefined ? b.toWalletId : cur.toWalletId,
      categoryId: b.categoryId !== undefined ? b.categoryId : cur.categoryId,
    };
    const check = createSchema.safeParse({
      ...merged,
      amount: b.amount ?? cur.amount.toString(),
      date: b.date ?? cur.date.toISOString().slice(0, 10),
    });
    if (!check.success)
      throw new AppError(422, "VALIDATION_ERROR", "Data yang dikirim belum valid.",
        check.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })));
    await assertRefs(req.userId, merged);
    const data = await prisma.transaction.update({
      where: { id: cur.id },
      data: {
        type: merged.type,
        walletId: merged.walletId,
        toWalletId: merged.type === "TRANSFER" ? merged.toWalletId : null,
        categoryId: merged.type === "TRANSFER" ? null : merged.categoryId,
        ...(b.amount && { amount: b.amount }),
        ...(b.date && { date: parseDate(b.date) }),
        ...(b.note !== undefined && { note: b.note }),
      },
      include,
    });
    res.json({ data });
  }),
);

/** Soft delete. POST /:id/restore untuk "Urungkan". */
transactionsRouter.delete(
  "/:id",
  validate(idParam, "params"),
  asyncHandler(async (req, res) => {
    const r = await prisma.transaction.updateMany({
      where: { id: req.params.id, userId: req.userId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (!r.count) throw notFound("Transaksi");
    res.status(204).end();
  }),
);

transactionsRouter.post(
  "/:id/restore",
  validate(idParam, "params"),
  asyncHandler(async (req, res) => {
    const r = await prisma.transaction.updateMany({
      where: { id: req.params.id, userId: req.userId, deletedAt: { not: null } },
      data: { deletedAt: null },
    });
    if (!r.count) throw notFound("Transaksi");
    res.status(204).end();
  }),
);
