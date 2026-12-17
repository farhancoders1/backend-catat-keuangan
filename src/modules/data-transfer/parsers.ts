import { parse as parseCsv } from "csv-parse/sync";
import ExcelJS from "exceljs";
import { badRequest } from "../../lib/errors";

export type Cell = string | number | Date | null;
export interface Table { headers: string[]; rows: Record<string, Cell>[] }

const MAX_ROWS = 20_000;

function normalizeCell(v: unknown): Cell {
  if (v === null || v === undefined) return null;
  if (v instanceof Date || typeof v === "number") return v;
  if (typeof v === "object") {
    const o = v as { result?: unknown; richText?: { text: string }[]; text?: string };
    if (o.richText) return o.richText.map((r) => r.text).join("");
    if (o.result !== undefined) return normalizeCell(o.result);
    if (o.text !== undefined) return String(o.text);
    return null;
  }
  const s = String(v).trim();
  return s === "" ? null : s;
}

function toTable(matrix: Cell[][]): Table {
  const headerRow = matrix.findIndex((r) => r.some((c) => c !== null));
  if (headerRow < 0) throw badRequest("File kosong.");
  const headers = matrix[headerRow].map((h, i) => (h === null ? `Kolom ${i + 1}` : String(h).trim()));
  if (new Set(headers).size !== headers.length) throw badRequest("Nama kolom pada baris pertama tidak boleh sama.");
  const rows = matrix.slice(headerRow + 1)
    .map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? null])) as Record<string, Cell>)
    .filter((r) => Object.values(r).some((c) => c !== null));
  if (rows.length > MAX_ROWS) throw badRequest(`Maksimal ${MAX_ROWS.toLocaleString("id-ID")} baris per impor.`);
  return { headers, rows };
}

export async function readTable(buffer: Buffer, filename: string): Promise<Table> {
  const ext = filename.toLowerCase().split(".").pop();
  if (ext === "csv") {
    let text = buffer.toString("utf8").replace(/^\uFEFF/, "");
    const first = text.split(/\r?\n/, 1)[0] ?? "";
    const delimiter = [";", "\t", ","].map((d) => [d, first.split(d).length] as const).sort((a, b) => b[1] - a[1])[0][0];
    try {
      const m = parseCsv(text, { delimiter, relax_column_count: true, skip_empty_lines: true, bom: true }) as string[][];
      return toTable(m.map((r) => r.map(normalizeCell)));
    } catch (e) {
      if (e instanceof Error && "status" in e) throw e;
      throw badRequest("File CSV tidak bisa dibaca. Pastikan formatnya benar.");
    } finally { text = ""; }
  }
  if (ext === "xlsx") {
    const wb = new ExcelJS.Workbook();
    try { await wb.xlsx.load(buffer as unknown as ArrayBuffer); }
    catch { throw badRequest("File XLSX tidak bisa dibaca. Pastikan bukan file rusak atau .xls lama."); }
    const ws = wb.worksheets[0];
    if (!ws) throw badRequest("File tidak memiliki lembar kerja.");
    const matrix: Cell[][] = [];
    ws.eachRow({ includeEmpty: false }, (row) => {
      const arr: Cell[] = [];
      for (let c = 1; c <= ws.columnCount; c++) arr.push(normalizeCell(row.getCell(c).value));
      matrix.push(arr);
    });
    return toTable(matrix);
  }
  throw badRequest("Format file harus .csv atau .xlsx.");
}

/** "Rp 1.250.000", "1,250,000.50", "1.250.000,50", "(5.000)", -5000 -> number */
export function parseAmount(v: Cell): number | null {
  if (v === null || v instanceof Date) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  let s = v.replace(/rp\.?/gi, "").replace(/\s/g, "");
  let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (s.startsWith("-")) { neg = true; s = s.slice(1); }
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  const dots = (s.match(/\./g) ?? []).length;
  const commas = (s.match(/,/g) ?? []).length;
  if (dots && commas) {
    const dec = s.lastIndexOf(".") > s.lastIndexOf(",") ? "." : ",";
    s = s.split(dec === "." ? "," : ".").join("").replace(dec, ".");
  } else if (commas) {
    s = commas === 1 && /,\d{1,2}$/.test(s) ? s.replace(",", ".") : s.replace(/,/g, "");
  } else if (dots) {
    s = dots === 1 && !/\.\d{3}$/.test(s) ? s : s.replace(/\./g, "");
  }
  const n = Number(s);
  return Number.isFinite(n) ? (neg ? -n : n) : null;
}

const MONTHS: Record<string, number> = {
  jan: 1, januari: 1, feb: 2, februari: 2, mar: 3, maret: 3, apr: 4, april: 4, mei: 5, may: 5,
  jun: 6, juni: 6, jul: 7, juli: 7, agu: 8, agt: 8, agustus: 8, aug: 8, sep: 9, sept: 9, september: 9,
  okt: 10, oktober: 10, oct: 10, nov: 11, november: 11, des: 12, desember: 12, dec: 12,
};

function ymd(y: number, m: number, d: number): string | null {
  if (y < 1900 || y > 2200) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return dt.toISOString().slice(0, 10);
}

/** Terima: Date, serial Excel, YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY, "17 Des 2026". */
export function parseDateValue(v: Cell): string | null {
  if (v === null) return null;
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v.toISOString().slice(0, 10);
  if (typeof v === "number") {
    if (v < 20000 || v > 80000) return null;
    return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10);
  }
  const s = v.trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return ymd(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (m) return ymd(+m[3], +m[2], +m[1]);
  m = s.match(/^(\d{1,2})\s+([A-Za-z]+)\.?\s+(\d{4})/);
  if (m && MONTHS[m[2].toLowerCase()]) return ymd(+m[3], MONTHS[m[2].toLowerCase()], +m[1]);
  return null;
}

export type ParsedType = "INCOME" | "EXPENSE" | "TRANSFER";
export function parseType(v: Cell): ParsedType | null {
  if (typeof v !== "string") return null;
  const s = v.trim().toLowerCase();
  if (["pemasukan", "masuk", "income", "in", "kredit", "credit", "+"].includes(s)) return "INCOME";
  if (["pengeluaran", "keluar", "expense", "out", "debit", "-"].includes(s)) return "EXPENSE";
  if (["transfer", "pindah"].includes(s)) return "TRANSFER";
  return null;
}

export const cellText = (v: Cell) => (v === null ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v));

const SYNONYMS: Record<string, string[]> = {
  date: ["tanggal", "tgl", "date", "waktu"],
  amount: ["nominal", "jumlah", "amount", "nilai", "total", "rp"],
  type: ["tipe", "jenis", "type", "pemasukan/pengeluaran"],
  category: ["kategori", "category", "pos", "keterangan kategori"],
  wallet: ["dompet", "akun", "rekening", "wallet", "account", "sumber"],
  note: ["catatan", "keterangan", "deskripsi", "note", "notes", "description", "memo"],
};

export function suggestMapping(headers: string[]) {
  const out: Record<string, string | null> = {};
  const used = new Set<string>();
  for (const [field, syns] of Object.entries(SYNONYMS)) {
    const h = headers.find((x) => !used.has(x) && syns.includes(x.trim().toLowerCase()));
    out[field] = h ?? null;
    if (h) used.add(h);
  }
  return out;
}
