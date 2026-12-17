import { z } from "zod";

export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD")
  .refine((s) => {
    const d = new Date(`${s}T00:00:00.000Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
  }, "Tanggal tidak valid");
export const isoMonth = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Format bulan harus YYYY-MM");
/** Nominal uang sebagai string desimal positif, mis. "125000.50". */
export const money = z
  .union([z.string(), z.number()])
  .transform((v) => String(v))
  .pipe(z.string().regex(/^\d{1,16}(\.\d{1,2})?$/, "Nominal tidak valid"))
  .refine((v) => Number(v) > 0, "Nominal harus lebih dari 0");
export const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Warna harus berformat #RRGGBB");
export const idParam = z.object({ id: z.string().min(1) });
