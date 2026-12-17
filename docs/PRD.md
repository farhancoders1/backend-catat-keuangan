# PRD — Website Pencatatan Keuangan ("Catat Keuangan")

| | |
|---|---|
| **Versi** | 0.1 (Draft) |
| **Tanggal** | 17 Desember 2026 |
| **Status** | Draft untuk review |
| **Dokumen terkait** | [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) |

---

## 1. Ringkasan

Catat Keuangan adalah aplikasi web untuk mencatat pemasukan dan pengeluaran pribadi secara rapi, cepat, dan bisa dipahami sekilas. Aplikasi ini menggantikan pencatatan manual di Excel yang cenderung berantakan: format tidak konsisten, rumus rusak, data tercecer di banyak file, dan sulit dilihat ringkasannya.

## 2. Latar Belakang & Masalah

Banyak orang mencatat keuangan di Excel/Google Sheets, dan masalahnya berulang:

| # | Masalah | Dampak |
|---|---|---|
| 1 | Format kolom tidak konsisten (tanggal, nominal, kategori diketik bebas) | Rekap salah, kategori ganda ("Makan", "makan", "Mkn") |
| 2 | Rumus rusak atau tertimpa tanpa sengaja | Saldo dan total tidak bisa dipercaya |
| 3 | Satu file per bulan/tahun, data tersebar | Sulit melihat tren jangka panjang |
| 4 | Input lambat, harus buka file dan cari baris kosong | Malas mencatat, data bolong |
| 5 | Tidak ada ringkasan visual otomatis | Pengguna tidak tahu uangnya habis ke mana |
| 6 | Tidak ada anggaran dan peringatan | Baru sadar boros setelah akhir bulan |
| 7 | Sulit dibuka dari ponsel | Pengeluaran tidak dicatat saat terjadi |

## 3. Tujuan & Non-Tujuan

### 3.1 Tujuan (Goals)
1. Mencatat transaksi dalam **≤ 10 detik** dan **≤ 3 klik/ketukan** dari dashboard.
2. Menampilkan kondisi keuangan (saldo, pemasukan, pengeluaran, sisa anggaran) **dalam satu layar**.
3. **Menghilangkan data berantakan** lewat input terstruktur: kategori, dompet, tanggal, dan nominal tervalidasi.
4. **Memudahkan migrasi dari Excel** lewat impor CSV/XLSX dan ekspor kembali.
5. Nyaman dipakai di ponsel maupun desktop (responsive).

### 3.2 Non-Tujuan (di luar MVP)
- Integrasi otomatis ke rekening bank/e-wallet (open banking).
- Fitur investasi, saham, atau kripto, dan saran keuangan personal.
- Multi-user kolaboratif (keuangan bersama/keluarga). Dijadwalkan fase berikutnya.
- Aplikasi mobile native. MVP berupa web responsive, PWA dipertimbangkan nanti.
- Pemindaian struk (OCR).

## 4. Target Pengguna

### 4.1 Persona
| Persona | Profil | Kebutuhan utama |
|---|---|---|
| **Rina — Karyawan, 27** | Gaji bulanan, mencatat di Excel tapi sering lupa | Tahu sisa uang bulan ini, input cepat dari HP |
| **Budi — Mahasiswa, 21** | Uang saku tidak tetap, banyak pengeluaran kecil | Anggaran harian/mingguan, peringatan boros |
| **Sari — Freelancer/UMKM kecil, 33** | Pemasukan tidak teratur, campur uang pribadi dan usaha | Pisah dompet, laporan bulanan, ekspor ke Excel |

### 4.2 Jobs To Be Done
- "Saat saya baru membayar sesuatu, saya ingin mencatatnya secepat mungkin agar tidak lupa."
- "Saat akhir bulan, saya ingin tahu uang saya habis ke mana tanpa menghitung manual."
- "Saat saya pindah dari Excel, saya ingin data lama saya ikut terbawa."

## 5. Ruang Lingkup MVP

### 5.1 Fitur Utama (Must Have)

#### F1. Autentikasi & Akun
- Registrasi dan login dengan email + password.
- Logout, ubah password, dan lupa password (tautan reset via email).
- Sesi aman: access token berumur pendek + refresh token di cookie `httpOnly`.
- Setiap pengguna hanya bisa mengakses data miliknya.

**Acceptance criteria**
- Password minimal 8 karakter, disimpan dengan hash (argon2/bcrypt).
- Percobaan login gagal berulang dibatasi (rate limit).
- Endpoint terproteksi mengembalikan 401 bila token tidak valid.

#### F2. Dompet / Akun Keuangan
- CRUD dompet (contoh: Tunai, BCA, GoPay) dengan tipe `CASH | BANK | EWALLET | OTHER`.
- Saldo awal per dompet; saldo berjalan dihitung dari transaksi.
- Arsipkan dompet (soft delete) agar riwayat tetap utuh.

#### F3. Transaksi
- Tipe transaksi: **Pemasukan**, **Pengeluaran**, **Transfer antar dompet**.
- Field: tanggal, nominal, kategori, dompet, catatan (opsional), tag (opsional).
- Tambah, ubah, hapus (soft delete dengan undo singkat).
- Daftar transaksi dengan **pencarian, filter** (rentang tanggal, kategori, dompet, tipe), **urut**, dan **pagination/infinite scroll**.
- **Quick add**: tombol aksi mengambang yang membuka form ringkas, dengan default tanggal hari ini dan dompet terakhir dipakai.

**Acceptance criteria**
- Nominal wajib > 0, tanggal wajib valid, kategori wajib sesuai tipe.
- Transfer mengurangi dompet asal dan menambah dompet tujuan, dan tidak dihitung sebagai pemasukan/pengeluaran di laporan.
- Setelah simpan, saldo dompet dan dashboard langsung diperbarui.

#### F4. Kategori
- Kategori bawaan (seed) untuk pemasukan dan pengeluaran, misalnya Gaji, Makan & Minum, Transportasi, Tagihan, Belanja, Hiburan, Kesehatan, Pendidikan.
- Pengguna dapat menambah, mengubah nama/warna/ikon, dan mengarsipkan kategori.
- Nama kategori unik per pengguna dan per tipe, tanpa duplikat.

#### F5. Dashboard
- Kartu ringkasan periode terpilih (default bulan berjalan): **Total Saldo, Pemasukan, Pengeluaran, Selisih**.
- Grafik pengeluaran per kategori (donut/bar) dan tren harian/bulanan (line/bar).
- 5 transaksi terbaru.
- Status anggaran (progress bar) untuk kategori yang punya anggaran.
- Pemilih periode: bulan ini, bulan lalu, 3 bulan, tahun ini, kustom.

#### F6. Anggaran (Budget)
- Anggaran bulanan per kategori pengeluaran.
- Progress terpakai vs batas, dengan status: aman (< 80%), hampir habis (80–100%), melebihi (> 100%).
- Peringatan visual di dashboard dan halaman anggaran.

#### F7. Impor & Ekspor (pemecah masalah Excel)
- **Impor** CSV/XLSX: unggah → pratinjau → petakan kolom → validasi → konfirmasi.
- Laporan hasil impor: baris sukses, baris gagal beserta alasannya.
- Pencocokan kategori otomatis berdasarkan nama; yang tidak cocok bisa dibuat baru atau dipetakan manual.
- **Ekspor** transaksi ke CSV/XLSX sesuai filter aktif.
- Sediakan **template Excel** yang bisa diunduh.

**Acceptance criteria**
- Impor 5.000 baris selesai ≤ 30 detik.
- Baris tidak valid tidak menggagalkan seluruh impor; pengguna dapat mengunduh daftar baris gagal.
- Impor bersifat atomik per batch (bisa dibatalkan/rollback satu batch).

### 5.2 Fitur Tambahan (Should Have, rilis setelah MVP)
- Transaksi berulang (gaji, langganan, cicilan) dengan pengingat.
- Tujuan menabung (savings goal).
- Mode gelap penuh dan preferensi tampilan.
- Laporan bulanan/tahunan dalam PDF.
- PWA (bisa dipasang di layar utama, dukungan offline terbatas).
- Multi-mata uang.

### 5.3 Ide Masa Depan (Could Have)
- Keuangan bersama (keluarga/pasangan) dengan peran akses.
- Lampiran struk/foto pada transaksi.
- Integrasi notifikasi (email/WhatsApp) untuk ringkasan mingguan.

## 6. User Stories (MVP)

| ID | Sebagai | Saya ingin | Agar |
|---|---|---|---|
| US-01 | Pengguna baru | mendaftar dengan email dan password | bisa menyimpan data keuangan saya |
| US-02 | Pengguna | membuat dompet dengan saldo awal | saldo saya sesuai kenyataan |
| US-03 | Pengguna | menambah pengeluaran dengan cepat | tidak lupa mencatat |
| US-04 | Pengguna | mencatat pemasukan | tahu total uang masuk |
| US-05 | Pengguna | mentransfer antar dompet | pergerakan uang antar akun tercatat |
| US-06 | Pengguna | memfilter dan mencari transaksi | menemukan transaksi tertentu |
| US-07 | Pengguna | melihat ringkasan bulan ini | tahu kondisi keuangan sekilas |
| US-08 | Pengguna | melihat pengeluaran per kategori | tahu uang habis ke mana |
| US-09 | Pengguna | menetapkan anggaran per kategori | pengeluaran terkendali |
| US-10 | Pengguna | mengimpor data dari Excel | tidak mengetik ulang data lama |
| US-11 | Pengguna | mengekspor data ke Excel/CSV | punya cadangan dan bisa dianalisis lanjut |
| US-12 | Pengguna | mengelola kategori sendiri | sesuai kebiasaan saya |

## 7. Alur Pengguna Utama

1. **Onboarding:** Daftar → buat dompet pertama (+ saldo awal) → pilih kategori bawaan → (opsional) impor dari Excel → Dashboard.
2. **Catat harian:** Dashboard → tombol "+" → isi nominal, kategori, dompet → Simpan → ringkasan terbarui.
3. **Tinjau bulanan:** Dashboard → pilih periode → lihat grafik → Laporan → ekspor.
4. **Kendali anggaran:** Anggaran → atur batas per kategori → pantau progress.

## 8. Struktur Halaman (React Router)

| Route | Halaman | Akses |
|---|---|---|
| `/login` | Masuk | Publik |
| `/register` | Daftar | Publik |
| `/forgot-password` | Lupa password | Publik |
| `/` | Dashboard | Privat |
| `/transactions` | Daftar transaksi + filter | Privat |
| `/wallets` | Kelola dompet | Privat |
| `/categories` | Kelola kategori | Privat |
| `/budgets` | Anggaran | Privat |
| `/reports` | Laporan & grafik | Privat |
| `/import-export` | Impor/ekspor data | Privat |
| `/settings` | Profil, password, preferensi | Privat |
| `*` | 404 | Publik |

Route privat dibungkus `ProtectedRoute`; pengguna yang belum login diarahkan ke `/login` dan kembali ke tujuan semula setelah masuk.

## 9. Requirement Non-Fungsional

| Area | Requirement |
|---|---|
| **Performa** | Dashboard tampil ≤ 2 detik (p95) untuk 10.000 transaksi. Respons API baca ≤ 300 ms (p95). Paginasi di server. |
| **Keamanan** | HTTPS, hash password, cookie `httpOnly` + `SameSite`, validasi input (Zod) di klien **dan** server, rate limiting, CORS terbatas, header keamanan (helmet), cegah SQL injection (Prisma), otorisasi per-pemilik di setiap query. |
| **Akurasi data** | Nominal uang **tidak memakai floating point**. Gunakan `Decimal` (DB) dan string/integer di API. Operasi saldo dalam transaksi database (atomik). |
| **Aksesibilitas** | Target WCAG 2.2 AA: kontras, fokus terlihat, navigasi keyboard, label form, jangan hanya mengandalkan warna. |
| **Responsif** | Mobile-first; breakpoint 360 px hingga desktop lebar. |
| **Lokalisasi** | Bahasa Indonesia, format `Rp 1.250.000`, tanggal `17 Des 2026`, zona waktu `Asia/Jakarta`. Struktur i18n siap bahasa lain. |
| **Keandalan** | Backup database harian, migrasi lewat Prisma Migrate, penanganan error terpusat. |
| **Privasi** | Data keuangan dianggap sensitif; tidak dibagikan ke pihak ketiga, tersedia hapus akun dan ekspor data. |
| **Observability** | Log terstruktur, ID permintaan, pelacakan error. |
| **Browser** | Versi terbaru Chrome, Edge, Firefox, Safari (2 rilis terakhir). |

## 10. Arsitektur & Teknologi

```
┌─────────────────────────┐        HTTPS / JSON        ┌──────────────────────────┐
│ Frontend (SPA)          │ ─────────────────────────▶ │ Backend (REST API)       │
│ React + Vite + TS       │ ◀───────────────────────── │ Node.js + Express + TS   │
│ Tailwind CSS            │                            │ Prisma ORM               │
│ React Router            │                            └────────────┬─────────────┘
└─────────────────────────┘                                         │
                                                            ┌───────▼────────┐
                                                            │  PostgreSQL    │
                                                            └────────────────┘
```

### 10.1 Frontend
| Kebutuhan | Pilihan |
|---|---|
| Framework | React 18+ + Vite + TypeScript (strict) |
| Styling | Tailwind CSS (token dari [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)) |
| Routing | React Router v6/v7 (data router) |
| Server state | TanStack Query *(disarankan)* |
| Form & validasi | React Hook Form + Zod *(disarankan)* |
| Grafik | Recharts *(disarankan)* |
| Ikon | lucide-react |
| Tanggal | date-fns (locale `id`) |

### 10.2 Backend
| Kebutuhan | Pilihan |
|---|---|
| Runtime/Framework | Node.js LTS + Express + TypeScript |
| ORM | Prisma + PostgreSQL |
| Validasi | Zod (skema dibagi/disalin antara FE & BE) |
| Auth | JWT (access) + refresh token di cookie `httpOnly`; hash dengan argon2 |
| Keamanan | helmet, cors, express-rate-limit |
| Impor/Ekspor | `csv-parse`, `exceljs`, `multer` untuk unggah |
| Testing | Vitest/Jest + Supertest |

> Catatan: pilihan bertanda *(disarankan)* adalah usulan, bukan keharusan. Bisa diganti sesuai preferensi tim.

### 10.3 Struktur Repositori (usulan)
```
website-catat-keuangan/
├─ docs/                  # PRD, design system
├─ frontend/
│  └─ src/
│     ├─ app/             # router, providers
│     ├─ components/ui/   # komponen dasar (Button, Input, Card, ...)
│     ├─ features/        # auth, transactions, wallets, budgets, ...
│     ├─ lib/             # api client, format, utils
│     └─ pages/
└─ backend/
   ├─ prisma/             # schema.prisma, migrations, seed
   └─ src/
      ├─ modules/         # auth, transactions, wallets, ... (routes/controller/service)
      ├─ middlewares/
      ├─ lib/
      └─ app.ts, server.ts
```

## 11. Model Data (Draft Prisma)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum WalletType      { CASH BANK EWALLET OTHER }
enum TransactionType { INCOME EXPENSE TRANSFER }
enum CategoryType    { INCOME EXPENSE }

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  name         String
  passwordHash String
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  wallets       Wallet[]
  categories    Category[]
  transactions  Transaction[]
  budgets       Budget[]
  refreshTokens RefreshToken[]
}

model RefreshToken {
  id        String    @id @default(cuid())
  userId    String
  tokenHash String    @unique
  expiresAt DateTime
  revokedAt DateTime?
  createdAt DateTime  @default(now())
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}

model Wallet {
  id             String     @id @default(cuid())
  userId         String
  name           String
  type           WalletType @default(CASH)
  initialBalance Decimal    @default(0) @db.Decimal(18, 2)
  color          String?
  archivedAt     DateTime?
  createdAt      DateTime   @default(now())
  updatedAt      DateTime   @updatedAt

  user         User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  transactions Transaction[] @relation("WalletTx")
  incoming     Transaction[] @relation("TransferTo")

  @@unique([userId, name])
}

model Category {
  id         String       @id @default(cuid())
  userId     String
  name       String
  type       CategoryType
  color      String?
  icon       String?
  archivedAt DateTime?
  createdAt  DateTime     @default(now())

  user         User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  transactions Transaction[]
  budgets      Budget[]

  @@unique([userId, type, name])
}

model Transaction {
  id          String          @id @default(cuid())
  userId      String
  type        TransactionType
  amount      Decimal         @db.Decimal(18, 2)   // selalu positif
  date        DateTime        @db.Date
  note        String?
  walletId    String
  toWalletId  String?                              // hanya untuk TRANSFER
  categoryId  String?                              // null untuk TRANSFER
  importBatch String?                              // id batch impor, untuk rollback
  deletedAt   DateTime?
  createdAt   DateTime        @default(now())
  updatedAt   DateTime        @updatedAt

  user     User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  wallet   Wallet    @relation("WalletTx", fields: [walletId], references: [id])
  toWallet Wallet?   @relation("TransferTo", fields: [toWalletId], references: [id])
  category Category? @relation(fields: [categoryId], references: [id])

  @@index([userId, date])
  @@index([userId, categoryId])
  @@index([userId, walletId])
}

model Budget {
  id         String   @id @default(cuid())
  userId     String
  categoryId String
  month      DateTime @db.Date                     // tanggal 1 pada bulan terkait
  limit      Decimal  @db.Decimal(18, 2)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  user     User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  category Category @relation(fields: [categoryId], references: [id])

  @@unique([userId, categoryId, month])
}
```

**Aturan data penting**
- `amount` selalu positif; arah ditentukan oleh `type`.
- Saldo dompet = `initialBalance` + pemasukan − pengeluaran ± transfer. Dihitung lewat query agregat, tidak disimpan ganda.
- `deletedAt` untuk soft delete; semua query default menyaring `deletedAt IS NULL`.
- `TRANSFER` mensyaratkan `toWalletId` ≠ `walletId` dan `categoryId` kosong.

## 12. Rancangan API (REST, prefix `/api/v1`)

Format sukses: `{ "data": ..., "meta": { ... } }`. Format error: `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [...] } }`.
Nominal dikirim sebagai **string desimal** (`"125000.00"`).

| Modul | Method & Path | Keterangan |
|---|---|---|
| Auth | `POST /auth/register` | Daftar |
| | `POST /auth/login` | Login, set cookie refresh |
| | `POST /auth/refresh` | Tukar refresh token |
| | `POST /auth/logout` | Cabut refresh token |
| | `POST /auth/forgot-password`, `POST /auth/reset-password` | Pemulihan |
| | `GET /me`, `PATCH /me`, `PATCH /me/password` | Profil |
| Wallet | `GET/POST /wallets`, `PATCH/DELETE /wallets/:id` | DELETE = arsipkan |
| Kategori | `GET/POST /categories`, `PATCH/DELETE /categories/:id` | |
| Transaksi | `GET /transactions` | Query: `from,to,type,categoryId,walletId,q,page,limit,sort` |
| | `POST /transactions`, `GET/PATCH/DELETE /transactions/:id` | |
| Anggaran | `GET /budgets?month=YYYY-MM`, `PUT /budgets` | Upsert per kategori-bulan |
| Laporan | `GET /reports/summary?from&to` | Total masuk/keluar/selisih |
| | `GET /reports/by-category?from&to&type` | Agregat per kategori |
| | `GET /reports/trend?from&to&interval=day\|month` | Deret waktu |
| Impor | `POST /import/preview` | Unggah file → pratinjau & saran pemetaan |
| | `POST /import/commit` | Simpan, balas ringkasan + id batch |
| | `DELETE /import/:batchId` | Rollback batch |
| Ekspor | `GET /export/transactions?format=csv\|xlsx&...filter` | Unduh |

## 13. Kategori Bawaan (Seed)

- **Pengeluaran:** Makan & Minum, Transportasi, Belanja, Tagihan & Utilitas, Tempat Tinggal, Kesehatan, Pendidikan, Hiburan, Hadiah & Donasi, Lainnya.
- **Pemasukan:** Gaji, Bonus, Usaha, Investasi, Hadiah, Lainnya.

## 14. Metrik Keberhasilan

| Metrik | Target (3 bulan setelah rilis) |
|---|---|
| Waktu rata-rata mencatat satu transaksi | ≤ 10 detik |
| Pengguna aktif mingguan mencatat ≥ 3 kali/minggu | ≥ 40% dari pengguna terdaftar |
| Retensi minggu ke-4 | ≥ 30% |
| Penyelesaian onboarding (daftar → transaksi pertama) | ≥ 70% |
| Keberhasilan impor tanpa error fatal | ≥ 95% |
| Skor kegunaan (SUS) | ≥ 75 |

## 15. Rencana Rilis

| Fase | Isi | Perkiraan |
|---|---|---|
| **0 — Fondasi** | Setup monorepo, CI, skema DB, auth, design system dasar | 1–2 minggu |
| **1 — Inti** | Dompet, kategori, transaksi (CRUD, filter), quick add | 2–3 minggu |
| **2 — Wawasan** | Dashboard, laporan, anggaran | 2 minggu |
| **3 — Migrasi** | Impor/ekspor CSV/XLSX, template | 1–2 minggu |
| **4 — Pemolesan** | Aksesibilitas, performa, pengujian, dokumentasi, beta tertutup | 1–2 minggu |

Perkiraan untuk satu pengembang; sesuaikan dengan kapasitas tim.

## 16. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Format Excel pengguna sangat beragam | Impor gagal/berantakan | Pratinjau + pemetaan kolom manual, laporan baris gagal, template resmi |
| Kesalahan pembulatan uang | Saldo tidak akurat | `Decimal`, tidak memakai `float`, uji unit untuk kalkulasi |
| Kebocoran data keuangan | Kepercayaan hilang | Otorisasi per-pemilik, HTTPS, hash password, audit keamanan sebelum rilis |
| Pengguna berhenti mencatat | Retensi rendah | Quick add, pengingat, ringkasan mingguan |
| Query lambat saat data besar | Dashboard lambat | Indeks DB, agregasi di server, paginasi |
| Cakupan melebar | Rilis tertunda | Patuhi batas MVP, fitur tambahan masuk backlog |

## 17. Pertanyaan Terbuka

1. Apakah MVP cukup satu mata uang (IDR)? *(asumsi: ya)*
2. Apakah perlu login sosial (Google) di MVP? *(asumsi: tidak)*
3. Apakah email transaksional (reset password) sudah punya penyedia (Resend, SES, SMTP)?
4. Target hosting dan deployment (VPS, Railway, Vercel + managed Postgres)?
5. Apakah akan berbayar atau gratis? Apakah perlu batas penggunaan?
6. Apakah anggaran perlu *rollover* (sisa dibawa ke bulan berikutnya)?

## 18. Asumsi

- Pengguna utama berbahasa Indonesia dan memakai mata uang Rupiah.
- Satu pengguna = satu ruang data pribadi (belum ada berbagi).
- Sebagian besar input terjadi di ponsel, jadi desain mobile-first.
- Tanggal transaksi dapat diubah mundur (pencatatan terlambat itu wajar).
