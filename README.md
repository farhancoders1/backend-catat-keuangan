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
| `npm test` | Tes (Vitest + Supertest) |

## Endpoint (`/api/v1`)

| Modul | Endpoint |
|---|---|
| Auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout` |
| Profil | `GET/PATCH /me`, `PATCH /me/password` |
| Dompet | `GET/POST /wallets`, `PATCH/DELETE /wallets/:id` (DELETE = arsipkan) |
| Kategori | `GET/POST /categories`, `PATCH/DELETE /categories/:id` |
| Transaksi | `GET/POST /transactions`, `GET/PATCH/DELETE /transactions/:id`, `POST /transactions/:id/restore` |
| Anggaran | `GET /budgets?month=YYYY-MM`, `PUT /budgets`, `DELETE /budgets/:id` |
| Laporan | `GET /reports/summary`, `/reports/by-category`, `/reports/trend` |
| Impor/Ekspor | `/import/*`, `/export/*` — **belum diimplementasikan** (fase 3, balas 501) |

Format sukses `{ data, meta? }`, format error `{ error: { code, message, details? } }`.
Nominal dikirim dan diterima sebagai string desimal, tidak memakai float.

## Belum ada
- Lupa/reset password (butuh penyedia email)
- Impor/ekspor CSV/XLSX
- Tes integrasi dengan database
