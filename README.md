# Backend — Catat Keuangan

REST API untuk aplikasi pencatatan keuangan. Node.js + Express + TypeScript + Prisma + PostgreSQL.
Spesifikasi lengkap ada di [docs/PRD.md](./docs/PRD.md).

## Menjalankan

```bash
npm install
cp .env.example .env            # lalu sesuaikan DATABASE_URL dan JWT_ACCESS_SECRET
docker compose up -d            # opsional: PostgreSQL lokal (port 5432)
npx prisma migrate dev          # buat tabel
npm run prisma:seed             # opsional: akun demo (demo@catatkeuangan.test / demo12345)
npm run dev                     # http://localhost:4000
```

| Skrip | Fungsi |
|---|---|
| `npm run dev` | Server dengan hot reload |
| `npm run build` / `npm start` | Build ke `dist/` dan jalankan |
| `npm run typecheck` | Cek tipe |
| `npm test` | Tes unit (parser impor) + tes integrasi bila `TEST_DATABASE_URL` diset |
| `npm run test:integration` | Hanya tes integrasi API dengan database sungguhan |

## Endpoint (`/api/v1`)

| Modul | Endpoint |
|---|---|
| Auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password` |
| Profil | `GET/PATCH /me`, `PATCH /me/password` |
| Dompet | `GET/POST /wallets`, `PATCH/DELETE /wallets/:id` (DELETE = arsipkan) |
| Kategori | `GET/POST /categories`, `PATCH/DELETE /categories/:id` |
| Transaksi | `GET/POST /transactions`, `GET/PATCH/DELETE /transactions/:id`, `POST /transactions/:id/restore` |
| Anggaran | `GET /budgets?month=YYYY-MM`, `PUT /budgets`, `DELETE /budgets/:id` |
| Laporan | `GET /reports/summary`, `/reports/by-category`, `/reports/trend` |
| Impor | `POST /import/preview`, `POST /import/commit` (`dryRun=true` untuk validasi), `DELETE /import/:batchId` (rollback) |
| Ekspor | `GET /export/transactions?format=csv\|xlsx&...filter`, `GET /export/template` |

Format sukses `{ data, meta? }`, format error `{ error: { code, message, details? } }`.
Nominal dikirim dan diterima sebagai string desimal, tidak memakai float.

## Tes

```bash
# tes integrasi memakai database sungguhan (dikosongkan oleh tes!). Gunakan DB khusus tes.
TEST_DATABASE_URL="postgresql://postgres:postgres@localhost:5432/catat_test" npm test
```

Tes integrasi mencakup auth (rotasi refresh token, reset password), isolasi data antar pengguna, saldo dompet, filter transaksi, anggaran, laporan, impor (CSV/XLSX, baris gagal, rollback, 5.000 baris < 30 dtk), dan ekspor. Tes end-to-end UI ada di repo frontend.

## Catatan
- Email reset password saat ini hanya dicetak ke log server. Sambungkan penyedia email di `src/lib/mailer.ts` untuk production.
- Impor: kolom wajib tanggal & nominal; mendukung `;`/`,`, format Rupiah (`Rp 1.250.000`), tanggal `DD/MM/YYYY`, `YYYY-MM-DD`, dan serial Excel. Transfer belum didukung saat impor.
