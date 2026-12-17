import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { asyncHandler } from "../../lib/async-handler";
import { notFound } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import { hexColor, idParam } from "../../lib/schemas";
import { requireAuth } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";

const createSchema = z.object({
  name: z.string().trim().min(1, "Nama dompet wajib diisi").max(60),
  type: z.enum(["CASH", "BANK", "EWALLET", "OTHER"]).default("CASH"),
  initialBalance: z.union([z.string(), z.number()]).transform(String).pipe(z.string().regex(/^-?\d{1,16}(\.\d{1,2})?$/)).default("0"),
  color: hexColor.optional(),
});
const updateSchema = createSchema.partial();

export const walletsRouter = Router();
walletsRouter.use(requireAuth);

/** Saldo = saldo awal + pemasukan - pengeluaran - transfer keluar + transfer masuk. */
async function withBalances(userId: string, includeArchived = false) {
  const wallets = await prisma.wallet.findMany({
    where: { userId, ...(includeArchived ? {} : { archivedAt: null }) },
    orderBy: { createdAt: "asc" },
  });
  const [own, incoming] = await Promise.all([
    prisma.transaction.groupBy({
      by: ["walletId", "type"],
      where: { userId, deletedAt: null },
      _sum: { amount: true },
    }),
    prisma.transaction.groupBy({
      by: ["toWalletId"],
      where: { userId, deletedAt: null, type: "TRANSFER", toWalletId: { not: null } },
      _sum: { amount: true },
    }),
  ]);
  return wallets.map((w) => {
    let balance = new Prisma.Decimal(w.initialBalance);
    for (const g of own) {
      if (g.walletId !== w.id || !g._sum.amount) continue;
      balance = g.type === "INCOME" ? balance.plus(g._sum.amount) : balance.minus(g._sum.amount);
    }
    for (const g of incoming) {
      if (g.toWalletId === w.id && g._sum.amount) balance = balance.plus(g._sum.amount);
    }
    return { ...w, balance: balance.toFixed(2) };
  });
}

walletsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json({ data: await withBalances(req.userId, req.query.includeArchived === "true") });
  }),
);

walletsRouter.post(
  "/",
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const w = await prisma.wallet.create({ data: { ...req.body, userId: req.userId } });
    res.status(201).json({ data: { ...w, balance: new Prisma.Decimal(w.initialBalance).toFixed(2) } });
  }),
);

walletsRouter.patch(
  "/:id",
  validate(idParam, "params"),
  validate(updateSchema),
  asyncHandler(async (req, res) => {
    const found = await prisma.wallet.findFirst({ where: { id: req.params.id, userId: req.userId } });
    if (!found) throw notFound("Dompet");
    res.json({ data: await prisma.wallet.update({ where: { id: found.id }, data: req.body }) });
  }),
);

/** DELETE = arsipkan, riwayat transaksi tetap utuh. */
walletsRouter.delete(
  "/:id",
  validate(idParam, "params"),
  asyncHandler(async (req, res) => {
    const r = await prisma.wallet.updateMany({
      where: { id: req.params.id, userId: req.userId },
      data: { archivedAt: new Date() },
    });
    if (!r.count) throw notFound("Dompet");
    res.status(204).end();
  }),
);
