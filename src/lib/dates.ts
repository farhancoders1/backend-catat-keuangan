/** "YYYY-MM-DD" -> Date UTC (kolom DATE di Postgres). */
export const parseDate = (s: string) => new Date(`${s}T00:00:00.000Z`);

/** "YYYY-MM" -> tanggal 1 bulan tersebut. */
export const parseMonth = (s: string) => new Date(`${s}-01T00:00:00.000Z`);

/** Tanggal terakhir bulan dari tanggal awal bulan. */
export const endOfMonth = (start: Date) =>
  new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0));
