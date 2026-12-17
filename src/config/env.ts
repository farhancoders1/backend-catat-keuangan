import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1).default("postgresql://postgres:postgres@localhost:5432/catat_keuangan"),
  AUTH_RATE_LIMIT: z.coerce.number().default(20),
  MAIL_LOG_FILE: z.string().optional(),
  APP_URL: z.string().default("http://localhost:5173"),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  JWT_ACCESS_SECRET: z.string().min(16).default("dev-only-secret-change-me-please-32chars"),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().default(30),
});

export const env = schema.parse(process.env);

if (env.NODE_ENV === "production" && env.JWT_ACCESS_SECRET.startsWith("dev-only")) {
  throw new Error("JWT_ACCESS_SECRET wajib diatur di production");
}
