# Design System — Catat Keuangan

| | |
|---|---|
| **Versi** | 0.1 (Draft) |
| **Tanggal** | 17 Desember 2026 |
| **Implementasi** | Tailwind CSS + React (komponen di `frontend/src/components/ui`) |
| **Dokumen terkait** | [PRD.md](./PRD.md) |

---

## 1. Prinsip Desain

| Prinsip | Arti dalam praktik |
|---|---|
| **Jelas dulu, cantik kemudian** | Angka uang adalah bintangnya. Hierarki visual mengutamakan nominal dan statusnya. |
| **Cepat dicatat** | Aksi utama (tambah transaksi) selalu dalam jangkauan. Default pintar, form seminimal mungkin. |
| **Tenang, bukan menghakimi** | Tampilan stabil dan ramah. Peringatan anggaran bersifat informatif, bukan menakut-nakuti. |
| **Warna punya makna, tidak berdiri sendiri** | Hijau = masuk, merah = keluar, tapi selalu ditemani tanda (+/−), ikon, atau label. |
| **Mobile-first, desktop-nyaman** | Dirancang dari layar 360 px, lalu diperluas. |
| **Konsisten & dapat diakses** | Satu set token, satu set komponen, target WCAG 2.2 AA. |

## 2. Tone & Suara (Microcopy)

- Bahasa Indonesia santai-sopan, kalimat pendek, kata kerja aktif.
- Hindari jargon akuntansi. Pakai "Pemasukan" dan "Pengeluaran", bukan "Debit/Kredit".
- Pesan error menjelaskan masalah **dan** cara memperbaikinya.

| Konteks | Contoh baik | Hindari |
|---|---|---|
| Tombol utama | "Simpan transaksi" | "Submit" |
| Empty state | "Belum ada transaksi bulan ini. Catat yang pertama yuk." | "Data kosong" |
| Error validasi | "Nominal harus lebih dari Rp 0." | "Invalid input" |
| Anggaran hampir habis | "Anggaran Makan tersisa 15%." | "PERINGATAN!!" |
| Hapus | "Transaksi dihapus. **Urungkan**" | "Berhasil menghapus data" |

## 3. Fondasi (Design Tokens)

### 3.1 Warna

#### Palet merek & netral
| Token | Hex | Penggunaan |
|---|---|---|
| `primary-50` | `#EEF2FF` | Latar lembut, hover item aktif |
| `primary-100` | `#E0E7FF` | Badge, highlight |
| `primary-500` | `#6366F1` | Fokus ring, grafik |
| `primary-600` | `#4F46E5` | **Tombol utama, tautan, item navigasi aktif** |
| `primary-700` | `#4338CA` | Hover tombol utama |
| `primary-800` | `#3730A3` | Pressed |
| `neutral-0` | `#FFFFFF` | Kartu, input |
| `neutral-50` | `#F8FAFC` | **Latar halaman** |
| `neutral-100` | `#F1F5F9` | Latar sekunder, tabel zebra |
| `neutral-200` | `#E2E8F0` | **Border** |
| `neutral-300` | `#CBD5E1` | Border input, pemisah kuat |
| `neutral-400` | `#94A3B8` | Placeholder, ikon pasif |
| `neutral-500` | `#64748B` | Teks tersier |
| `neutral-600` | `#475569` | **Teks sekunder** |
| `neutral-900` | `#0F172A` | **Teks utama** |

#### Warna semantik keuangan
| Token | Hex | Kontras di putih | Penggunaan |
|---|---|---|---|
| `income-50` | `#ECFDF5` | – | Latar badge/baris pemasukan |
| `income-600` | `#059669` | 3.8:1 | Ikon, grafik, elemen besar |
| `income-700` | `#047857` | 5.5:1 | **Teks nominal pemasukan** |
| `expense-50` | `#FFF1F2` | – | Latar badge pengeluaran |
| `expense-600` | `#E11D48` | 4.7:1 | **Teks nominal pengeluaran**, ikon |
| `expense-700` | `#BE123C` | 6.4:1 | Hover, teks kecil |
| `transfer-600` | `#0284C7` | 4.1:1 | Transfer (netral, bukan masuk/keluar) |

#### Warna status
| Token | Hex | Penggunaan |
|---|---|---|
| `success-600` | `#16A34A` | Berhasil, anggaran aman |
| `warning-500` | `#F59E0B` | Anggaran hampir habis (teks pakai `warning-700` `#B45309`) |
| `danger-600` | `#DC2626` | Error, anggaran melebihi, aksi hapus |
| `info-600` | `#0284C7` | Informasi |

#### Warna kategori (untuk grafik & lencana, 10 warna berurutan)
`#6366F1` `#0EA5E9` `#14B8A6` `#22C55E` `#EAB308` `#F97316` `#EF4444` `#EC4899` `#A855F7` `#64748B`
Urutan sudah dipilih agar berdekatan tetap mudah dibedakan. Selalu sertakan label atau legenda, jangan mengandalkan warna saja.

#### Aturan penggunaan warna
- Nominal pemasukan: `income-700` dengan awalan **`+`**. Pengeluaran: `expense-600` dengan awalan **`−`**. Transfer: `neutral-900` tanpa tanda.
- Warna merah/hijau **tidak** dipakai sebagai satu-satunya pembeda (cek untuk buta warna).
- Jangan memakai `primary` untuk menandai nilai uang, karena `primary` hanya untuk aksi dan navigasi.

#### Mode gelap (fase lanjut)
Token disusun dengan CSS variables sehingga mode gelap tinggal menukar nilai.
| Token | Terang | Gelap |
|---|---|---|
| `--bg` | `#F8FAFC` | `#0B1120` |
| `--surface` | `#FFFFFF` | `#111827` |
| `--border` | `#E2E8F0` | `#1F2937` |
| `--text` | `#0F172A` | `#F1F5F9` |
| `--text-muted` | `#475569` | `#94A3B8` |
| `--income` | `#047857` | `#34D399` |
| `--expense` | `#E11D48` | `#FB7185` |

### 3.2 Tipografi

- **Font utama:** `Inter` (variabel), cadangan `system-ui, -apple-system, "Segoe UI", sans-serif`.
- **Angka:** aktifkan `font-variant-numeric: tabular-nums` (`tabular-nums` di Tailwind) pada semua nominal agar digit sejajar.
- **Font mono (opsional, kode/ID):** `JetBrains Mono`.

| Gaya | Ukuran / Line-height | Berat | Kelas Tailwind | Penggunaan |
|---|---|---|---|---|
| Display | 36 / 44 | 700 | `text-4xl font-bold` | Saldo utama di dashboard |
| H1 | 28 / 36 | 700 | `text-[28px] leading-9 font-bold` | Judul halaman |
| H2 | 22 / 30 | 600 | `text-[22px] leading-[30px] font-semibold` | Judul seksi |
| H3 | 18 / 26 | 600 | `text-lg font-semibold` | Judul kartu |
| Body | 16 / 24 | 400 | `text-base` | Teks umum (minimum 16 px di input mobile, mencegah zoom iOS) |
| Body kecil | 14 / 20 | 400 | `text-sm` | Tabel, deskripsi |
| Caption | 12 / 16 | 500 | `text-xs font-medium` | Label kecil, metadata |
| Nominal besar | 24 / 32 | 700 tabular | `text-2xl font-bold tabular-nums` | Kartu ringkasan |

### 3.3 Spasi
Skala 4 px (default Tailwind): `1=4 · 2=8 · 3=12 · 4=16 · 5=20 · 6=24 · 8=32 · 10=40 · 12=48 · 16=64`.

| Konteks | Nilai |
|---|---|
| Padding kartu | `p-4` (mobile), `p-6` (≥ md) |
| Jarak antar kartu | `gap-4` (mobile), `gap-6` (≥ md) |
| Jarak label–input | `gap-1.5` |
| Jarak antar field form | `gap-4` |
| Padding halaman | `px-4` (mobile), `px-6` (md), `px-8` (lg) |

### 3.4 Radius, Bayangan, Border
| Token | Nilai | Penggunaan |
|---|---|---|
| `radius-sm` | 6 px (`rounded-md`) | Badge, chip |
| `radius-md` | 8 px (`rounded-lg`) | **Input, tombol** |
| `radius-lg` | 12 px (`rounded-xl`) | **Kartu** |
| `radius-xl` | 16 px (`rounded-2xl`) | Modal, bottom sheet |
| `radius-full` | 9999 px | Avatar, FAB, pill |

| Elevasi | Nilai | Penggunaan |
|---|---|---|
| `shadow-xs` | `0 1px 2px rgb(15 23 42 / .05)` | Kartu default, input |
| `shadow-sm` | `0 1px 3px rgb(15 23 42 / .08), 0 1px 2px rgb(15 23 42 / .04)` | Kartu hover |
| `shadow-md` | `0 4px 12px rgb(15 23 42 / .10)` | Dropdown, popover |
| `shadow-lg` | `0 12px 32px rgb(15 23 42 / .16)` | Modal, FAB |

Border standar: `1px solid neutral-200`.

### 3.5 Layout & Breakpoint
| Nama | Lebar | Perilaku |
|---|---|---|
| base | 0–639 | Satu kolom, **bottom navigation**, FAB tambah |
| `sm` | ≥ 640 | Kartu ringkasan 2 kolom |
| `md` | ≥ 768 | Sidebar ringkas (ikon), tabel penuh |
| `lg` | ≥ 1024 | **Sidebar penuh 256 px**, grid 12 kolom |
| `xl` | ≥ 1280 | Konten maksimum `max-w-7xl` (1280 px), rata tengah |

Kerangka halaman (app shell):
```
Desktop (lg+)                              Mobile
┌────────┬────────────────────────┐       ┌──────────────────┐
│Sidebar │ Topbar (periode, user) │       │ Topbar           │
│        ├────────────────────────┤       ├──────────────────┤
│ nav    │  Konten (max-w-7xl)    │       │  Konten          │
│        │                        │       │            [ + ] │
└────────┴────────────────────────┘       ├──────────────────┤
                                          │ Bottom nav (5)   │
                                          └──────────────────┘
```
Navigasi utama (urutan): Dashboard · Transaksi · Anggaran · Laporan · Lainnya (Dompet, Kategori, Impor/Ekspor, Pengaturan).

### 3.6 Ikon
- Pustaka: **lucide-react**, goresan 1.75 px, ukuran 16 / 20 / 24.
- Ikon dekoratif diberi `aria-hidden="true"`. Ikon yang berdiri sendiri wajib punya `aria-label`.
- Ikon kategori dipilih dari set tetap (utensils, car, shopping-bag, receipt, home, heart-pulse, graduation-cap, gamepad-2, gift, wallet, dll.).

### 3.7 Gerak (Motion)
| Token | Nilai | Penggunaan |
|---|---|---|
| `duration-fast` | 120 ms | Hover, fokus, toggle |
| `duration-base` | 200 ms | Dropdown, toast, tab |
| `duration-slow` | 300 ms | Modal/sheet masuk, progress bar |
| `ease-standard` | `cubic-bezier(.2, 0, 0, 1)` | Semua transisi umum |

Hormati `prefers-reduced-motion`: matikan animasi non-esensial (ganti dengan fade singkat atau tanpa animasi).

### 3.8 Z-index
`base 0 · sticky 10 · dropdown 20 · fab 30 · modal-backdrop 40 · modal 50 · toast 60`

## 4. Implementasi Token di Tailwind

> Contoh untuk **Tailwind v4** (konfigurasi di CSS). Untuk v3, pindahkan nilai yang sama ke `theme.extend` pada `tailwind.config.ts`.

`frontend/src/index.css`
```css
@import "tailwindcss";

@theme {
  --font-sans: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;

  --color-primary-50:  #EEF2FF;
  --color-primary-100: #E0E7FF;
  --color-primary-500: #6366F1;
  --color-primary-600: #4F46E5;
  --color-primary-700: #4338CA;
  --color-primary-800: #3730A3;

  --color-income-50:  #ECFDF5;
  --color-income-600: #059669;
  --color-income-700: #047857;
  --color-expense-50:  #FFF1F2;
  --color-expense-600: #E11D48;
  --color-expense-700: #BE123C;
  --color-transfer-600: #0284C7;

  --color-success-600: #16A34A;
  --color-warning-500: #F59E0B;
  --color-warning-700: #B45309;
  --color-danger-600:  #DC2626;
  --color-info-600:    #0284C7;

  --radius-card: 12px;
  --shadow-card: 0 1px 2px rgb(15 23 42 / .05);
  --shadow-pop:  0 4px 12px rgb(15 23 42 / .10);
  --shadow-modal: 0 12px 32px rgb(15 23 42 / .16);
}

:root {
  --bg: #F8FAFC;  --surface: #FFFFFF;  --border: #E2E8F0;
  --text: #0F172A; --text-muted: #475569;
}
.dark {
  --bg: #0B1120;  --surface: #111827;  --border: #1F2937;
  --text: #F1F5F9; --text-muted: #94A3B8;
}

body { background: var(--bg); color: var(--text); font-family: var(--font-sans); }
.money { font-variant-numeric: tabular-nums; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
```

## 5. Format Data (Lokalisasi)

Satu modul `lib/format.ts` dipakai di seluruh aplikasi, jangan memformat manual di komponen.

| Jenis | Format | Contoh |
|---|---|---|
| Mata uang | `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })` | `Rp 1.250.000` |
| Nominal bertanda | `+`/`−` (U+2212) di depan | `−Rp 45.000`, `+Rp 5.000.000` |
| Ringkas (grafik) | `notation: 'compact'` | `Rp 1,2 jt` |
| Tanggal | `17 Des 2026` (`date-fns`, locale `id`) | |
| Tanggal relatif | "Hari ini", "Kemarin", lalu tanggal penuh | |
| Bulan/periode | `Desember 2026` | |
| Persentase | 0 desimal, `72%` | |

> Nominal dari API berupa string desimal. Konversi ke `number` hanya saat menampilkan; hitungan uang tetap di server atau memakai pustaka desimal.

## 6. Komponen

Semua komponen dibuat sebagai komponen React yang dapat diketik penuh (TypeScript), memakai Tailwind, dan dapat diakses (gunakan primitif aksesibel seperti Radix UI atau Headless UI untuk dialog, dropdown, tab, tooltip).

### 6.1 Daftar Komponen

| Kategori | Komponen |
|---|---|
| **Aksi** | Button, IconButton, FAB, LinkButton |
| **Input** | TextField, MoneyInput, DateField, Select, Combobox (kategori), Textarea, Checkbox, Radio, Switch, SegmentedControl (Masuk/Keluar/Transfer), FileDropzone |
| **Tampilan data** | Card, StatCard, Badge, CategoryChip, Table/List, Avatar, ProgressBar, Chart (Donut, Bar, Line), Skeleton |
| **Umpan balik** | Toast, Alert, EmptyState, Spinner, InlineError |
| **Overlay** | Modal, Drawer / BottomSheet, Popover, Tooltip, ConfirmDialog |
| **Navigasi** | Sidebar, BottomNav, Topbar, Tabs, Breadcrumb, Pagination, PeriodPicker |

### 6.2 Button

| Varian | Gaya | Penggunaan |
|---|---|---|
| `primary` | Latar `primary-600`, teks putih | Satu aksi utama per tampilan |
| `secondary` | Latar putih, border `neutral-300`, teks `neutral-900` | Aksi pendukung |
| `ghost` | Tanpa latar, teks `neutral-700`, hover `neutral-100` | Aksi tersier, toolbar |
| `danger` | Latar `danger-600`, teks putih | Hapus/aksi destruktif |

| Ukuran | Tinggi | Padding X | Teks |
|---|---|---|---|
| `sm` | 32 px | 12 | 14 |
| `md` | 40 px (default) | 16 | 14 |
| `lg` | 48 px | 20 | 16 |

Target sentuh minimal **44 × 44 px** di mobile (gunakan `lg` atau tambahkan area klik).

State: default → hover (`primary-700`) → active (`primary-800`) → **focus-visible** (ring 2 px `primary-500`, offset 2 px) → disabled (opasitas 50%, `cursor-not-allowed`) → loading (spinner di kiri, teks tetap, klik dinonaktifkan).

```tsx
<Button variant="primary" size="md" loading={isPending}>Simpan transaksi</Button>
```

### 6.3 Form & Input

- Label selalu terlihat di atas field (bukan hanya placeholder).
- Tinggi input 40 px (mobile 44 px), radius 8 px, border `neutral-300`, fokus: border `primary-600` + ring `primary-500/30`.
- Teks bantuan di bawah field (`text-sm text-neutral-600`). Error: border `danger-600`, ikon + pesan `text-danger-600`, dihubungkan lewat `aria-describedby` dan `aria-invalid`.
- Wajib diisi ditandai `*` dan atribut `required`. Validasi saat `blur` dan saat submit.

**MoneyInput**
- Awalan "Rp" tetap, pemisah ribuan titik otomatis saat mengetik (`1.250.000`), `inputmode="numeric"`.
- Nilai internal disimpan sebagai string angka murni, tanpa titik.
- Rata kanan dan `tabular-nums`. Mendukung tombol cepat (+10rb, +50rb, +100rb) opsional.

**SegmentedControl Tipe Transaksi**
`[ Pengeluaran | Pemasukan | Transfer ]`. Aktif memakai warna semantik (`expense-600` / `income-700` / `transfer-600`) sehingga pengguna langsung tahu mode yang dipilih. Ini juga memengaruhi daftar kategori.

**Form Tambah Transaksi (Quick Add)**
```
┌──────────────────────────────────┐
│  Tambah transaksi            ✕   │
│ [Pengeluaran|Pemasukan|Transfer] │
│                                  │
│  Nominal                         │
│  Rp  45.000                      │  ← fokus otomatis, tampil besar
│                                  │
│  Kategori   [🍴 Makan & Minum ▾] │
│  Dompet     [BCA ▾]              │
│  Tanggal    [17 Des 2026 ▾]      │  ← default hari ini
│  Catatan    [opsional........]   │
│                                  │
│  [ Batal ]      [Simpan transaksi]│
└──────────────────────────────────┘
```
Desktop: modal 480 px. Mobile: bottom sheet penuh dengan tombol simpan menempel di bawah. Tekan `Enter` untuk menyimpan; `Esc` menutup.

### 6.4 Card & StatCard

- Kartu: latar `surface`, border `neutral-200`, radius 12 px, `shadow-xs`, padding 16/24.
- **StatCard**: judul kecil (caption) + nominal besar + indikator perubahan (opsional).

```
┌───────────────────────┐
│ Pemasukan             │   caption, neutral-600
│ +Rp 8.500.000         │   nominal besar, income-700
│ ▲ 12% vs bulan lalu   │   caption
└───────────────────────┘
```
Empat kartu ringkasan dashboard: **Total Saldo**, **Pemasukan**, **Pengeluaran**, **Selisih**.

### 6.5 Daftar/Tabel Transaksi

- **Desktop:** tabel dengan kolom Tanggal · Kategori · Catatan · Dompet · Nominal (rata kanan). Header lengket (sticky), baris tinggi 56 px, hover `neutral-50`.
- **Mobile:** daftar kartu ringkas dikelompokkan per tanggal ("Hari ini", "Kemarin", "15 Des 2026"). Setiap item: ikon kategori berwarna di lingkaran 40 px, nama kategori + catatan, nominal di kanan.
- Geser (swipe) atau menu "⋯" untuk Ubah/Hapus. Hapus menampilkan toast dengan **Urungkan**.
- Loading memakai **Skeleton**, bukan spinner penuh halaman.

### 6.6 Badge & CategoryChip
- Badge status (anggaran): `Aman` (hijau), `Hampir habis` (kuning), `Melebihi` (merah). Selalu berisi teks, bukan sekadar titik warna.
- CategoryChip: lingkaran ikon berwarna kategori (latar warna 15% + ikon warna penuh) + nama.

### 6.7 ProgressBar (Anggaran)
| Terpakai | Warna bar | Label |
|---|---|---|
| < 80% | `success-600` | Aman |
| 80–100% | `warning-500` | Hampir habis |
| > 100% | `danger-600` | Melebihi |

Tinggi 8 px, radius penuh, animasi lebar 300 ms. Teks pendamping: "Rp 450.000 dari Rp 600.000 · sisa Rp 150.000". Gunakan `role="progressbar"` dengan `aria-valuenow/min/max`.

### 6.8 Grafik
- Pustaka: Recharts (atau setara), dibungkus komponen sendiri agar gaya seragam.
- **Donut:** pengeluaran per kategori, maksimal 6 irisan + "Lainnya"; total di tengah; legenda berisi nama, nominal, dan persentase.
- **Bar/Line:** tren pemasukan vs pengeluaran. Pemasukan `income-600`, pengeluaran `expense-600`. Garis grid tipis `neutral-200`, sumbu `neutral-500` 12 px.
- Tooltip menampilkan tanggal/kategori dan nominal terformat.
- Sediakan ringkasan teks atau tabel alternatif (`aria-label` / bagian "Lihat sebagai tabel") untuk pembaca layar.
- Selalu tangani state kosong ("Belum ada data untuk periode ini") dan loading.

### 6.9 Toast & Alert
- **Toast:** kanan-bawah (desktop), tengah-bawah di atas bottom nav (mobile). Hilang otomatis setelah 5 detik; toast dengan aksi (Urungkan) bertahan 8 detik. `role="status"` (error: `role="alert"`).
- **Alert inline:** blok berwarna lembut (`*-50`) + ikon + teks, untuk pesan yang menetap di halaman.

### 6.10 Modal / Bottom Sheet / ConfirmDialog
- Jebakan fokus (focus trap), `Esc` menutup, klik latar menutup (kecuali form belum disimpan, maka minta konfirmasi).
- ConfirmDialog untuk aksi destruktif: judul jelas ("Hapus dompet BCA?"), jelaskan dampaknya, tombol `danger` bertuliskan aksi ("Hapus"), bukan "OK".

### 6.11 Empty State
Ikon/ilustrasi sederhana + judul + penjelasan satu kalimat + satu tombol aksi.
- Transaksi: "Belum ada transaksi" → **Catat transaksi pertama**
- Dompet: "Tambahkan dompet pertama" → **Tambah dompet**
- Impor: "Punya data di Excel?" → **Impor dari Excel**

### 6.12 Alur Impor (komponen khusus)
Stepper 4 langkah: **Unggah → Petakan kolom → Tinjau → Selesai**.
- Dropzone dengan batas tipe (.csv, .xlsx) dan ukuran, plus tautan "Unduh template".
- Tabel pratinjau 10 baris pertama; baris bermasalah diberi latar `warning-50`/`expense-50` dan ikon + alasan.
- Ringkasan akhir: "4.870 berhasil · 130 dilewati" + tombol **Unduh baris gagal** dan **Batalkan impor**.

## 7. Pola Halaman

### 7.1 Dashboard
```
Topbar: [Desember 2026 ▾]                          [Avatar]
──────────────────────────────────────────────────────────
[Total Saldo] [Pemasukan] [Pengeluaran] [Selisih]     ← StatCard ×4
──────────────────────────────────────────────────────────
[ Pengeluaran per kategori (Donut) ] [ Tren (Bar/Line) ]
──────────────────────────────────────────────────────────
[ Anggaran (Progress ×n) ]           [ Transaksi terbaru ]
```
Mobile: kartu ditumpuk; StatCard 2×2; FAB "+" di kanan-bawah.

### 7.2 Halaman Daftar (Transaksi, Dompet, Kategori)
Judul + tombol aksi utama di kanan → bilah filter/pencarian → daftar/tabel → paginasi. Filter di mobile masuk ke bottom sheet.

### 7.3 Halaman Auth
Satu kolom terpusat (maks 400 px) di atas latar `neutral-50`, logo di atas, form di dalam kartu. Pesan error di atas form (`role="alert"`) dan di bawah field terkait.

## 8. State Standar (setiap data/halaman)

| State | Tampilan |
|---|---|
| **Loading** | Skeleton dengan bentuk konten (bukan spinner penuh halaman) |
| **Kosong** | EmptyState + aksi |
| **Error** | Alert/inline error + tombol "Coba lagi" |
| **Sukses** | Toast ringkas, data langsung diperbarui (optimistic update bila aman) |
| **Offline** | Banner "Kamu sedang offline" (fase PWA) |

## 9. Aksesibilitas (WCAG 2.2 AA)

- **Kontras:** teks normal ≥ 4.5:1, teks besar & ikon penting ≥ 3:1. Nominal memakai varian `income-700` / `expense-600` yang memenuhi syarat. `income-600` dan `warning-500` tidak untuk teks kecil.
- **Fokus:** semua elemen interaktif punya `:focus-visible` jelas (ring 2 px, kontras ≥ 3:1). Jangan pernah `outline: none` tanpa pengganti.
- **Keyboard:** seluruh alur dapat dioperasikan tanpa mouse; urutan tab logis; tautan "Lewati ke konten" di awal halaman.
- **Pembaca layar:** landmark (`header`, `nav`, `main`), judul berurutan (satu `h1` per halaman), label terkait input, `aria-live` untuk toast & hasil filter, grafik punya alternatif teks.
- **Target sentuh:** ≥ 44 × 44 px (WCAG 2.2 minimal 24 px).
- **Tidak bergantung warna:** tanda +/−, ikon, dan label menyertai warna.
- **Zoom/teks:** layout tidak rusak pada zoom 200% dan ukuran font diperbesar.
- **Gerak:** hormati `prefers-reduced-motion`.
- **Bahasa:** `<html lang="id">`.

## 10. Struktur Kode Komponen

```
frontend/src/
├─ components/
│  └─ ui/
│     ├─ button.tsx
│     ├─ money-input.tsx
│     ├─ card.tsx
│     ├─ stat-card.tsx
│     ├─ progress-bar.tsx
│     ├─ badge.tsx
│     ├─ modal.tsx
│     ├─ toast.tsx
│     └─ ...
├─ lib/
│  ├─ format.ts         # formatRupiah, formatTanggal, dll.
│  └─ cn.ts             # helper clsx + tailwind-merge
└─ index.css            # token @theme
```

Konvensi:
- Variasi komponen memakai `class-variance-authority` (cva) + `tailwind-merge` agar override kelas aman.
- Komponen `ui/` tidak tahu soal domain (tidak memanggil API); komponen domain ada di `features/*`.
- Setiap komponen punya props bertipe, mendukung `className`, dan meneruskan `ref` bila perlu.
- Dokumentasikan komponen di Storybook *(opsional, fase lanjut)*.

Contoh Button dengan cva:
```tsx
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const button = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 " +
  "disabled:opacity-50 disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        primary: "bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800",
        secondary: "bg-white text-neutral-900 border border-neutral-300 hover:bg-neutral-50",
        ghost: "text-neutral-700 hover:bg-neutral-100",
        danger: "bg-danger-600 text-white hover:bg-red-700",
      },
      size: { sm: "h-8 px-3 text-sm", md: "h-10 px-4 text-sm", lg: "h-12 px-5 text-base" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof button> & { loading?: boolean };

export function Button({ variant, size, loading, className, children, ...rest }: Props) {
  return (
    <button className={cn(button({ variant, size }), className)} disabled={loading || rest.disabled} {...rest}>
      {children}
    </button>
  );
}
```

## 11. Checklist Kualitas Antarmuka

Sebelum sebuah halaman/komponen dianggap selesai:

- [ ] Memakai token (tidak ada warna/ukuran hard-coded)
- [ ] State: default, hover, fokus, aktif, disabled, loading, kosong, error
- [ ] Teruji di 360 px, 768 px, 1280 px
- [ ] Bisa dioperasikan dengan keyboard; fokus terlihat
- [ ] Kontras lolos (cek dengan alat kontras)
- [ ] Nominal memakai `tabular-nums` dan format dari `lib/format.ts`
- [ ] Teks (microcopy) sesuai panduan tone
- [ ] Tidak ada layout shift saat loading (skeleton sesuai ukuran)

## 12. Aset Merek (usulan awal)

- **Nama kerja:** Catat Keuangan *(dapat diganti dengan nama merek final)*.
- **Logo:** monogram sederhana (buku catatan/koin) pada kotak `primary-600` berradius 8 px; versi horizontal dan ikon-saja.
- **Favicon:** ikon-saja 32 × 32 dan 180 × 180 (Apple touch).
- **Tema warna browser:** `<meta name="theme-color" content="#4F46E5">`.

## 13. Hal yang Perlu Diputuskan

1. Tailwind v4 (konfigurasi CSS) atau v3 (`tailwind.config.ts`)? Dokumen ini memakai v4; nilai token sama untuk keduanya.
2. Memakai pustaka primitif aksesibel (Radix UI / Headless UI) atau shadcn/ui sebagai basis komponen? *(disarankan shadcn/ui karena berbasis Tailwind + Radix dan kodenya dimiliki sendiri)*
3. Warna merek final (indigo ini adalah usulan awal).
4. Kapan mode gelap dirilis (MVP atau pasca-MVP)?
