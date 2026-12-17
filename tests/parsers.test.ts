import { describe, expect, it } from "vitest";
import { parseAmount, parseDateValue, parseType, suggestMapping } from "../src/modules/data-transfer/parsers";

describe("parseAmount", () => {
  it.each([
    ["Rp 1.250.000", 1250000],
    ["1.250.000,50", 1250000.5],
    ["1,250,000.50", 1250000.5],
    ["45000", 45000],
    ["45.000", 45000],
    ["12,5", 12.5],
    ["-5.000", -5000],
    ["(5.000)", -5000],
    ["Rp. 10.000", 10000],
  ])("%s -> %s", (input, expected) => expect(parseAmount(input)).toBe(expected));

  it("menolak teks bukan angka", () => {
    expect(parseAmount("abc")).toBeNull();
    expect(parseAmount("")).toBeNull();
    expect(parseAmount(null)).toBeNull();
  });
});

describe("parseDateValue", () => {
  it.each([
    ["2026-12-17", "2026-12-17"],
    ["17/12/2026", "2026-12-17"],
    ["17-12-2026", "2026-12-17"],
    ["17.12.2026", "2026-12-17"],
    ["17 Des 2026", "2026-12-17"],
    ["1 Agustus 2026", "2026-08-01"],
  ])("%s", (input, expected) => expect(parseDateValue(input)).toBe(expected));

  it("serial Excel dan objek Date", () => {
    expect(parseDateValue(46373)).toBe("2026-12-17");
    expect(parseDateValue(new Date("2026-12-17T00:00:00Z"))).toBe("2026-12-17");
  });

  it("menolak tanggal tidak nyata", () => {
    expect(parseDateValue("31/02/2026")).toBeNull();
    expect(parseDateValue("kemarin")).toBeNull();
  });
});

describe("parseType & suggestMapping", () => {
  it("mengenali tipe", () => {
    expect(parseType("Pemasukan")).toBe("INCOME");
    expect(parseType(" keluar ")).toBe("EXPENSE");
    expect(parseType("Transfer")).toBe("TRANSFER");
    expect(parseType("apa")).toBeNull();
  });
  it("menyarankan pemetaan dari nama kolom", () => {
    const m = suggestMapping(["Tgl", "Jumlah", "Keterangan", "Kategori"]);
    expect(m).toMatchObject({ date: "Tgl", amount: "Jumlah", category: "Kategori", note: "Keterangan" });
  });
});
