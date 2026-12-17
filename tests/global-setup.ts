import { execSync } from "node:child_process";

/** Terapkan migrasi ke database tes (hanya bila TEST_DATABASE_URL diset). */
export default function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) return;
  execSync("npx prisma migrate deploy", { stdio: "ignore", env: { ...process.env, DATABASE_URL: url } });
}
