import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const run = !!process.env.TEST_DATABASE_URL;

describe.skipIf(!run)("API end-to-end (database sungguhan)", () => {
  let app: import("express").Express;
  let prisma: typeof import("../src/lib/prisma").prisma;
  let outbox: typeof import("../src/lib/mailer").outbox;
  const A = { name: "Alice", email: "alice@test.dev", password: "password123" };
  const B = { name: "Bob", email: "bob@test.dev", password: "password123" };
  let tokenA = "", tokenB = "", cookieA: string[] = [];
  let wBca = "", wCash = "", catFood = "", catSalary = "";
  let txId = "";
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
  const get = (url: string, t = tokenA) => request(app).get(`/api/v1${url}`).set(auth(t));
  const send = (m: "post" | "patch" | "put" | "delete", url: string, body?: object, t = tokenA) =>
    request(app)[m](`/api/v1${url}`).set(auth(t)).send(body);

  beforeAll(async () => {
    ({ prisma } = await import("../src/lib/prisma"));
    ({ outbox } = await import("../src/lib/mailer"));
    app = (await import("../src/app")).createApp();
    await prisma.$executeRawUnsafe('TRUNCATE "User" CASCADE');
  });
  afterAll(async () => { await prisma?.$disconnect(); });

  describe("auth", () => {
    it("register membuat akun + kategori bawaan", async () => {
      const r = await request(app).post("/api/v1/auth/register").send(A);
      expect(r.status).toBe(201);
      tokenA = r.body.data.accessToken;
      cookieA = r.headers["set-cookie"] as unknown as string[];
      expect(cookieA.join()).toMatch(/rt=.*HttpOnly/i);
      const cats = await get("/categories");
      expect(cats.body.data.length).toBe(16);
      catFood = cats.body.data.find((c: any) => c.name === "Makan & Minum").id;
      catSalary = cats.body.data.find((c: any) => c.name === "Gaji").id;
      tokenB = (await request(app).post("/api/v1/auth/register").send(B)).body.data.accessToken;
    });
    it("email ganda ditolak 409", async () => {
      expect((await request(app).post("/api/v1/auth/register").send(A)).status).toBe(409);
    });
    it("login salah 401, benar 200", async () => {
      expect((await request(app).post("/api/v1/auth/login").send({ email: A.email, password: "salah-salah" })).status).toBe(401);
      expect((await request(app).post("/api/v1/auth/login").send({ email: A.email, password: A.password })).status).toBe(200);
    });
    it("refresh memutar token; token lama tidak bisa dipakai lagi", async () => {
      const r1 = await request(app).post("/api/v1/auth/refresh").set("Cookie", cookieA);
      expect(r1.status).toBe(200);
      expect(r1.body.data.accessToken).toBeTruthy();
      expect((await request(app).post("/api/v1/auth/refresh").set("Cookie", cookieA)).status).toBe(401);
    });
    it("profil & ganti password", async () => {
      expect((await send("patch", "/me", { name: "Alice Baru" })).body.data.name).toBe("Alice Baru");
      expect((await send("patch", "/me/password", { currentPassword: "xxxxxxxx", newPassword: "passwordbaru1" })).status).toBe(401);
    });
    it("lupa & reset password", async () => {
      await request(app).post("/api/v1/auth/forgot-password").send({ email: "tidak@ada.dev" }).expect(200);
      expect(outbox.length).toBe(0);
      await request(app).post("/api/v1/auth/forgot-password").send({ email: B.email }).expect(200);
      const token = outbox[0].text.match(/token=([\w-]+)/)![1];
      await request(app).post("/api/v1/auth/reset-password").send({ token, password: "rahasiabaru1" }).expect(204);
      await request(app).post("/api/v1/auth/reset-password").send({ token, password: "rahasiabaru2" }).expect(400);
      expect((await request(app).post("/api/v1/auth/login").send({ email: B.email, password: B.password })).status).toBe(401);
      const ok = await request(app).post("/api/v1/auth/login").send({ email: B.email, password: "rahasiabaru1" });
      expect(ok.status).toBe(200);
      tokenB = ok.body.data.accessToken;
    });
  });

  describe("dompet & transaksi", () => {
    it("membuat dompet dengan saldo awal", async () => {
      wBca = (await send("post", "/wallets", { name: "BCA", type: "BANK", initialBalance: "1000000" })).body.data.id;
      wCash = (await send("post", "/wallets", { name: "Tunai" })).body.data.id;
      expect((await send("post", "/wallets", { name: "BCA" })).status).toBe(409);
    });
    it("validasi transaksi", async () => {
      const base = { amount: "1000", date: "2026-12-01", walletId: wBca };
      expect((await send("post", "/transactions", { ...base, type: "EXPENSE" })).status).toBe(422);
      expect((await send("post", "/transactions", { ...base, type: "EXPENSE", categoryId: catSalary })).status).toBe(422);
      expect((await send("post", "/transactions", { ...base, amount: "0", type: "EXPENSE", categoryId: catFood })).status).toBe(422);
      expect((await send("post", "/transactions", { ...base, type: "TRANSFER", toWalletId: wBca })).status).toBe(422);
      expect((await send("post", "/transactions", { ...base, date: "2026-13-45", type: "EXPENSE", categoryId: catFood })).status).toBe(422);
    });
    it("mencatat pemasukan, pengeluaran, transfer; saldo benar", async () => {
      await send("post", "/transactions", { type: "INCOME", amount: "5000000", date: "2026-12-01", walletId: wBca, categoryId: catSalary }).expect(201);
      const e = await send("post", "/transactions", { type: "EXPENSE", amount: 45000, date: "2026-12-10", walletId: wBca, categoryId: catFood, note: "makan siang" });
      expect(e.status).toBe(201);
      txId = e.body.data.id;
      await send("post", "/transactions", { type: "TRANSFER", amount: "200000", date: "2026-12-11", walletId: wBca, toWalletId: wCash }).expect(201);
      const w = (await get("/wallets")).body.data;
      expect(w.find((x: any) => x.id === wBca).balance).toBe("5755000.00");
      expect(w.find((x: any) => x.id === wCash).balance).toBe("200000.00");
    });
    it("filter, cari, urut, paginasi", async () => {
      expect((await get("/transactions?q=MAKAN")).body.data.length).toBe(1);
      expect((await get("/transactions?type=TRANSFER")).body.meta.total).toBe(1);
      expect((await get(`/transactions?walletId=${wCash}`)).body.meta.total).toBe(1);
      expect((await get("/transactions?from=2026-12-05&to=2026-12-31")).body.meta.total).toBe(2);
      expect((await get("/transactions?sort=amount_desc&limit=1")).body.data[0].type).toBe("INCOME");
      expect((await get("/transactions?limit=2&page=2")).body.data.length).toBe(1);
    });
    it("ubah transaksi", async () => {
      const r = await send("patch", `/transactions/${txId}`, { amount: "50000", note: "makan malam" });
      expect(r.body.data.amount).toBe("50000");
      expect((await send("patch", `/transactions/${txId}`, { type: "INCOME" })).status).toBe(422);
    });
    it("data pengguna lain tidak bisa diakses", async () => {
      expect((await get(`/transactions/${txId}`, tokenB)).status).toBe(404);
      expect((await send("delete", `/transactions/${txId}`, undefined, tokenB)).status).toBe(404);
      expect((await send("patch", `/wallets/${wBca}`, { name: "x" }, tokenB)).status).toBe(404);
      expect((await send("post", "/transactions", { type: "INCOME", amount: "1", date: "2026-12-01", walletId: wBca, categoryId: catSalary }, tokenB)).status).toBe(400);
      expect((await get("/transactions", tokenB)).body.meta.total).toBe(0);
    });
    it("hapus lunak dan urungkan", async () => {
      await send("delete", `/transactions/${txId}`).expect(204);
      expect((await get(`/transactions/${txId}`)).status).toBe(404);
      expect((await get("/wallets")).body.data.find((x: any) => x.id === wBca).balance).toBe("5800000.00");
      await send("post", `/transactions/${txId}/restore`).expect(204);
      expect((await get(`/transactions/${txId}`)).status).toBe(200);
    });
    it("arsip dompet menyembunyikannya tapi riwayat tetap", async () => {
      const w = (await send("post", "/wallets", { name: "Lama" })).body.data.id;
      await send("delete", `/wallets/${w}`).expect(204);
      expect((await get("/wallets")).body.data.some((x: any) => x.id === w)).toBe(false);
    });
  });

  describe("kategori, anggaran, laporan", () => {
    it("CRUD kategori; duplikat ditolak", async () => {
      const c = await send("post", "/categories", { name: "Kopi", type: "EXPENSE", color: "#112233" });
      expect(c.status).toBe(201);
      expect((await send("post", "/categories", { name: "Kopi", type: "EXPENSE" })).status).toBe(409);
      expect((await send("patch", `/categories/${c.body.data.id}`, { name: "Ngopi" })).body.data.name).toBe("Ngopi");
      await send("delete", `/categories/${c.body.data.id}`).expect(204);
    });
    it("anggaran: terpakai, persen, status", async () => {
      await send("put", "/budgets", { categoryId: catFood, month: "2026-12", limit: "60000" }).expect(200);
      const b = (await get("/budgets?month=2026-12")).body.data[0];
      expect(b).toMatchObject({ spent: "50000.00", percent: 83, status: "WARNING", remaining: "10000.00" });
      await send("put", "/budgets", { categoryId: catFood, month: "2026-12", limit: "40000" });
      expect((await get("/budgets?month=2026-12")).body.data[0].status).toBe("OVER");
      expect((await send("put", "/budgets", { categoryId: catSalary, month: "2026-12", limit: "1" })).status).toBe(400);
    });
    it("laporan ringkasan, per kategori, tren", async () => {
      const s = (await get("/reports/summary?from=2026-12-01&to=2026-12-31")).body.data;
      expect(s).toMatchObject({ income: "5000000.00", expense: "50000.00", net: "4950000.00" });
      const bc = await get("/reports/by-category?from=2026-12-01&to=2026-12-31");
      expect(bc.body.data[0]).toMatchObject({ name: "Makan & Minum", percent: 100 });
      const tr = (await get("/reports/trend?from=2026-12-01&to=2026-12-31")).body.data;
      expect(tr.map((x: any) => x.date)).toEqual(["2026-12-01", "2026-12-10"]);
      expect((await get("/reports/trend?from=2026-01-01&to=2026-12-31&interval=month")).body.data[0].date).toBe("2026-12-01");
    });
  });

  describe("impor & ekspor", () => {
    const csv = [
      "Tgl;Jenis;Kategori;Jumlah;Keterangan",
      "01/11/2026;Pemasukan;Gaji;Rp 7.500.000;Gaji November",
      "02/11/2026;Pengeluaran;Transportasi;25.000;Ojek",
      "03/11/2026;Pengeluaran;Kategori Baru;10.000,50;Eksperimen",
      "bukan-tanggal;Pengeluaran;Belanja;5.000;rusak",
      "05/11/2026;Pengeluaran;Belanja;abc;nominal rusak",
      "06/11/2026;Aneh;Belanja;1.000;tipe rusak",
    ].join("\n");
    const mapping = { date: "Tgl", type: "Jenis", category: "Kategori", amount: "Jumlah", note: "Keterangan" };
    let batchId = "";

    it("pratinjau menyarankan pemetaan", async () => {
      const r = await request(app).post("/api/v1/import/preview").set(auth(tokenA)).attach("file", Buffer.from(csv), "data.csv");
      expect(r.status).toBe(200);
      expect(r.body.data).toMatchObject({ totalRows: 6, headers: ["Tgl", "Jenis", "Kategori", "Jumlah", "Keterangan"] });
      expect(r.body.data.suggestedMapping).toMatchObject({ date: "Tgl", amount: "Jumlah", type: "Jenis" });
    });
    it("menolak format tidak didukung dan tanpa dompet", async () => {
      expect((await request(app).post("/api/v1/import/preview").set(auth(tokenA)).attach("file", Buffer.from("x"), "a.txt")).status).toBe(400);
      const r = await request(app).post("/api/v1/import/commit").set(auth(tokenA))
        .field("mapping", JSON.stringify(mapping)).attach("file", Buffer.from(csv), "data.csv");
      expect(r.status).toBe(400);
    });
    it("dryRun memvalidasi tanpa menyimpan", async () => {
      const r = await request(app).post("/api/v1/import/commit").set(auth(tokenA))
        .field("mapping", JSON.stringify(mapping)).field("walletId", wBca).field("dryRun", "true")
        .attach("file", Buffer.from(csv), "data.csv");
      expect(r.status).toBe(200);
      expect(r.body.data).toMatchObject({ imported: 3, failed: 3, dryRun: true, batchId: null });
      expect((await get("/transactions?from=2026-11-01&to=2026-11-30")).body.meta.total).toBe(0);
    });
    it("commit: baris valid masuk, baris rusak dilaporkan", async () => {
      const r = await request(app).post("/api/v1/import/commit").set(auth(tokenA))
        .field("mapping", JSON.stringify(mapping)).field("walletId", wBca)
        .attach("file", Buffer.from(csv), "data.csv");
      expect(r.status).toBe(201);
      expect(r.body.data).toMatchObject({ imported: 3, failed: 3, createdCategories: 1 });
      expect(r.body.data.errors.map((e: any) => e.row)).toEqual([5, 6, 7]);
      batchId = r.body.data.batchId;
      const list = (await get("/transactions?from=2026-11-01&to=2026-11-30&limit=50")).body.data;
      expect(list.length).toBe(3);
      expect(list.find((t: any) => t.note === "Eksperimen").amount).toBe("10000.5");
    });
    it("rollback batch", async () => {
      const r = await send("delete", `/import/${batchId}`);
      expect(r.body.data.removed).toBe(3);
      expect((await get("/transactions?from=2026-11-01&to=2026-11-30")).body.meta.total).toBe(0);
    });
    it("tanpa kolom tipe: nominal negatif = pengeluaran; dompet per baris", async () => {
      const c2 = "Tanggal,Nominal,Dompet\n2026-10-01,-15000,Tunai\n2026-10-02,300000,BCA\n2026-10-03,1000,Tidak Ada\n";
      const r = await request(app).post("/api/v1/import/commit").set(auth(tokenA))
        .field("mapping", JSON.stringify({ date: "Tanggal", amount: "Nominal", wallet: "Dompet" })).field("walletId", wBca)
        .attach("file", Buffer.from(c2), "b.csv");
      expect(r.body.data).toMatchObject({ imported: 2, failed: 1 });
      const t = (await get("/transactions?from=2026-10-01&to=2026-10-31&sort=date_asc")).body.data;
      expect(t.map((x: any) => [x.type, x.wallet.name])).toEqual([["EXPENSE", "Tunai"], ["INCOME", "BCA"]]);
    });
    it("impor 5.000 baris < 30 detik", async () => {
      const lines = ["Tanggal,Tipe,Kategori,Nominal"];
      for (let i = 0; i < 5000; i++) lines.push(`2025-0${(i % 9) + 1}-1${i % 9},Pengeluaran,Belanja,${1000 + i}`);
      const t0 = Date.now();
      const r = await request(app).post("/api/v1/import/commit").set(auth(tokenA))
        .field("mapping", JSON.stringify({ date: "Tanggal", type: "Tipe", category: "Kategori", amount: "Nominal" })).field("walletId", wBca)
        .attach("file", Buffer.from(lines.join("\n")), "big.csv");
      expect(r.body.data.imported).toBe(5000);
      expect(Date.now() - t0).toBeLessThan(30_000);
    });
    it("ekspor CSV dan XLSX sesuai filter; template", async () => {
      const csvRes = await get("/export/transactions?format=csv&from=2026-12-01&to=2026-12-31");
      expect(csvRes.headers["content-type"]).toMatch(/text\/csv/);
      const lines = csvRes.text.replace("\uFEFF", "").trim().split(/\r\n/);
      expect(lines[0]).toBe("Tanggal,Tipe,Kategori,Dompet,Dompet Tujuan,Nominal,Catatan");
      expect(lines.length).toBe(4);
      const x = await get("/export/transactions?format=xlsx").buffer(true).parse((res, cb) => {
        const chunks: Buffer[] = []; res.on("data", (c: Buffer) => chunks.push(c)); res.on("end", () => cb(null, Buffer.concat(chunks)));
      });
      expect(x.headers["content-type"]).toMatch(/spreadsheetml/);
      expect((x.body as Buffer).subarray(0, 2).toString()).toBe("PK");
      expect((await get("/export/template?format=csv")).text).toContain("Tanggal,Tipe,Kategori,Dompet,Nominal,Catatan");
    });
    it("hasil ekspor bisa diimpor kembali (round-trip XLSX)", async () => {
      const x = await get("/export/transactions?format=xlsx&from=2026-12-01&to=2026-12-31").buffer(true).parse((res, cb) => {
        const chunks: Buffer[] = []; res.on("data", (c: Buffer) => chunks.push(c)); res.on("end", () => cb(null, Buffer.concat(chunks)));
      });
      const p = await request(app).post("/api/v1/import/preview").set(auth(tokenA)).attach("file", x.body as Buffer, "export.xlsx");
      expect(p.status).toBe(200);
      expect(p.body.data.totalRows).toBe(3);
      expect(p.body.data.sample[0].Tanggal).toBe("2026-12-01");
    });
    it("ekspor melindungi dari formula injection", async () => {
      await send("post", "/transactions", { type: "EXPENSE", amount: "1000", date: "2026-12-20", walletId: wBca, categoryId: catFood, note: "=HYPERLINK(\"http://x\")" });
      const r = await get("/export/transactions?format=csv&from=2026-12-20&to=2026-12-20");
      expect(r.text).toContain("\"'=HYPERLINK");
    });
  });
});
