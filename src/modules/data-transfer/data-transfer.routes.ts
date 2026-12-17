import crypto from "node:crypto";
import { Router } from "express";
import ExcelJS from "exceljs";
import multer from "multer";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { asyncHandler } from "../../lib/async-handler";
import { AppError, badRequest } from "../../lib/errors";
import { parseDate } from "../../lib/dates";
import { prisma } from "../../lib/prisma";
import { isoDate } from "../../lib/schemas";
import { requireAuth } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";
import { cellText, parseAmount, parseDateValue, parseType, readTable, suggestMapping, type Cell } from "./parsers";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    /\.(csv|xlsx)$/i.test(file.originalname) ? cb(null, true) : cb(badRequest("Format file harus .csv atau .xlsx.")),
});

const mappingSchema = z.object({
  date: z.string().min(1, "Kolom tanggal wajib dipetakan"),
  amount: z.string().min(1, "Kolom nominal wajib dipetakan"),
  type: z.string().nullish(),
  category: z.string().nullish(),
  wallet: z.string().nullish(),
  note: z.string().nullish(),
});

export const importRouter = Router();
importRouter.use(requireAuth);

importRouter.post("/preview", upload.single("file"), asyncHandler(async (req, res) => {
  if (!req.file) throw badRequest("File belum dipilih.");
  const t = await readTable(req.file.buffer, req.file.originalname);
  res.json({
    data: {
      headers: t.headers,
      totalRows: t.rows.length,
      sample: t.rows.slice(0, 10).map((r) => Object.fromEntries(t.headers.map((h) => [h, cellText(r[h])]))),
      suggestedMapping: suggestMapping(t.headers),
    },
  });
}));

interface RowError { row: number; reason: string; data: Record<string, string> }

importRouter.post("/commit", upload.single("file"), asyncHandler(async (req, res) => {
  if (!req.file) throw badRequest("File belum dipilih.");
  let mapping: z.infer<typeof mappingSchema>;
  try { mapping = mappingSchema.parse(JSON.parse(String(req.body.mapping ?? "{}"))); }
  catch (e) {
    throw new AppError(422, "VALIDATION_ERROR", e instanceof z.ZodError ? e.issues[0].message : "Pemetaan kolom tidak valid.");
  }
  const userId = req.userId;
  const defaultWalletId = String(req.body.walletId ?? "");
  const createCategories = String(req.body.createCategories ?? "true") !== "false";
  const dryRun = String(req.body.dryRun ?? "false") === "true";

  const defaultWallet = await prisma.wallet.findFirst({ where: { id: defaultWalletId, userId, archivedAt: null } });
  if (!defaultWallet) throw badRequest("Pilih dompet bawaan untuk transaksi yang diimpor.");

  const table = await readTable(req.file.buffer, req.file.originalname);
  for (const col of [mapping.date, mapping.amount, mapping.type, mapping.category, mapping.wallet, mapping.note])
    if (col && !table.headers.includes(col)) throw badRequest(`Kolom "${col}" tidak ada di file.`);

  const [wallets, cats] = await Promise.all([
    prisma.wallet.findMany({ where: { userId, archivedAt: null } }),
    prisma.category.findMany({ where: { userId, archivedAt: null } }),
  ]);
  const walletByName = new Map(wallets.map((w) => [w.name.toLowerCase(), w.id]));
  const catKey = (type: string, name: string) => `${type}:${name.trim().toLowerCase()}`;
  const catByKey = new Map(cats.map((c) => [catKey(c.type, c.name), c.id]));
  const toCreate = new Map<string, { type: "INCOME" | "EXPENSE"; name: string }>();

  const errors: RowError[] = [];
  const valid: { type: "INCOME" | "EXPENSE"; amount: string; date: string; note: string | null; walletId: string; catKey: string }[] = [];

  table.rows.forEach((r, i) => {
    const rowNo = i + 2;
    const fail = (reason: string) => errors.push({ row: rowNo, reason, data: Object.fromEntries(table.headers.map((h) => [h, cellText(r[h])])) });
    const get = (c?: string | null): Cell => (c ? r[c] ?? null : null);

    const date = parseDateValue(get(mapping.date));
    if (!date) return fail("Tanggal kosong atau formatnya tidak dikenali");
    const raw = parseAmount(get(mapping.amount));
    if (raw === null || raw === 0) return fail("Nominal kosong, nol, atau tidak valid");

    let type: "INCOME" | "EXPENSE";
    if (mapping.type) {
      const pt = parseType(get(mapping.type));
      if (pt === "TRANSFER") return fail("Transfer belum didukung saat impor");
      if (!pt) return fail("Tipe harus Pemasukan atau Pengeluaran");
      type = pt;
    } else type = raw < 0 ? "EXPENSE" : "INCOME";

    const amount = Math.abs(raw);
    if (amount >= 1e15) return fail("Nominal terlalu besar");

    let walletId = defaultWallet.id;
    const wName = cellText(get(mapping.wallet)).trim();
    if (wName) {
      const id = walletByName.get(wName.toLowerCase());
      if (!id) return fail(`Dompet "${wName}" tidak ditemukan`);
      walletId = id;
    }

    const catName = cellText(get(mapping.category)).trim() || "Lainnya";
    const key = catKey(type, catName);
    if (!catByKey.has(key)) {
      if (!createCategories) return fail(`Kategori "${catName}" tidak ditemukan`);
      if (catName.length > 60) return fail("Nama kategori terlalu panjang");
      toCreate.set(key, { type, name: catName });
    }
    valid.push({ type, amount: amount.toFixed(2), date, note: cellText(get(mapping.note)).trim().slice(0, 500) || null, walletId, catKey: key });
  });

  if (valid.length === 0) {
    return res.json({ data: { batchId: null, imported: 0, failed: errors.length, createdCategories: 0, errors, dryRun } });
  }

  if (dryRun) {
    return res.json({ data: { batchId: null, imported: valid.length, failed: errors.length, createdCategories: toCreate.size, errors, dryRun: true } });
  }

  const batchId = crypto.randomUUID();
  await prisma.$transaction(async (tx) => {
    for (const [key, c] of toCreate) {
      const row = await tx.category.upsert({
        where: { userId_type_name: { userId, type: c.type, name: c.name } },
        create: { userId, type: c.type, name: c.name }, update: { archivedAt: null },
      });
      catByKey.set(key, row.id);
    }
    for (let i = 0; i < valid.length; i += 1000) {
      await tx.transaction.createMany({
        data: valid.slice(i, i + 1000).map((v) => ({
          userId, type: v.type, amount: v.amount, date: parseDate(v.date), note: v.note,
          walletId: v.walletId, categoryId: catByKey.get(v.catKey)!, importBatch: batchId,
        })),
      });
    }
  }, { timeout: 60_000, maxWait: 10_000 });

  res.status(201).json({
    data: { batchId, imported: valid.length, failed: errors.length, createdCategories: toCreate.size, errors, dryRun: false },
  });
}));

/** Batalkan satu batch impor (hapus semua transaksi dari batch tsb). */
importRouter.delete("/:batchId", asyncHandler(async (req, res) => {
  const r = await prisma.transaction.deleteMany({ where: { userId: req.userId, importBatch: String(req.params.batchId) } });
  res.json({ data: { removed: r.count } });
}));

// ---------------------------------------------------------------- export
export const exportRouter = Router();
exportRouter.use(requireAuth);

const exportQuery = z.object({
  format: z.enum(["csv", "xlsx"]).default("xlsx"),
  from: isoDate.optional(),
  to: isoDate.optional(),
  type: z.enum(["INCOME", "EXPENSE", "TRANSFER"]).optional(),
  categoryId: z.string().optional(),
  walletId: z.string().optional(),
  q: z.string().trim().optional(),
});

const TYPE_LABEL = { INCOME: "Pemasukan", EXPENSE: "Pengeluaran", TRANSFER: "Transfer" } as const;
const HEADERS = ["Tanggal", "Tipe", "Kategori", "Dompet", "Dompet Tujuan", "Nominal", "Catatan"];

/** Cegah formula injection saat dibuka di Excel. */
const safe = (s: string) => (/^[=+\-@\t\r]/.test(s) ? `'${s}` : s);
const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

async function send(res: import("express").Response, format: "csv" | "xlsx", name: string, rows: (string | number)[][], header: string[], widths?: number[]) {
  if (format === "csv") {
    const body = "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${name}.csv"`);
    return res.send(body);
  }
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Transaksi");
  ws.addRow(header).font = { bold: true };
  rows.forEach((r) => ws.addRow(r));
  ws.columns.forEach((c, i) => { c.width = widths?.[i] ?? 18; });
  ws.views = [{ state: "frozen", ySplit: 1 }];
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="${name}.xlsx"`);
  await wb.xlsx.write(res);
  res.end();
}

exportRouter.get("/transactions", validate(exportQuery, "query"), asyncHandler(async (req, res) => {
  const q = req.query as unknown as z.infer<typeof exportQuery>;
  const where: Prisma.TransactionWhereInput = {
    userId: req.userId, deletedAt: null,
    ...(q.type && { type: q.type }),
    ...(q.categoryId && { categoryId: q.categoryId }),
    ...(q.walletId && { OR: [{ walletId: q.walletId }, { toWalletId: q.walletId }] }),
    ...((q.from || q.to) && { date: { ...(q.from && { gte: parseDate(q.from) }), ...(q.to && { lte: parseDate(q.to) }) } }),
    ...(q.q && { note: { contains: q.q, mode: "insensitive" } }),
  };
  const items = await prisma.transaction.findMany({
    where, orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    include: { category: { select: { name: true } }, wallet: { select: { name: true } }, toWallet: { select: { name: true } } },
  });
  const rows = items.map((t) => [
    t.date.toISOString().slice(0, 10), TYPE_LABEL[t.type], safe(t.category?.name ?? ""), safe(t.wallet.name),
    safe(t.toWallet?.name ?? ""), Number(t.amount), safe(t.note ?? ""),
  ]);
  await send(res, q.format, `transaksi-${new Date().toISOString().slice(0, 10)}`, rows, HEADERS, [14, 14, 22, 18, 18, 16, 36]);
}));

exportRouter.get("/template", validate(z.object({ format: z.enum(["csv", "xlsx"]).default("xlsx") }), "query"), asyncHandler(async (req, res) => {
  const format = (req.query as { format: "csv" | "xlsx" }).format;
  const header = ["Tanggal", "Tipe", "Kategori", "Dompet", "Nominal", "Catatan"];
  const rows = [
    ["2026-12-01", "Pemasukan", "Gaji", "BCA", 5000000, "Gaji Desember"],
    ["2026-12-02", "Pengeluaran", "Makan & Minum", "Tunai", 45000, "Makan siang"],
  ];
  await send(res, format, "template-impor-transaksi", rows, header);
}));
