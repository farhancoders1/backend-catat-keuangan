export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what = "Data") => new AppError(404, "NOT_FOUND", `${what} tidak ditemukan.`);
export const badRequest = (message: string, details?: unknown) =>
  new AppError(400, "BAD_REQUEST", message, details);
export const unauthorized = (message = "Silakan masuk terlebih dahulu.") =>
  new AppError(401, "UNAUTHORIZED", message);
export const conflict = (message: string) => new AppError(409, "CONFLICT", message);
