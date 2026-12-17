import { appendFileSync } from "node:fs";
import { env } from "../config/env";

export interface Mail { to: string; subject: string; text: string }

/**
 * Pengirim email. Saat ini hanya mencatat ke log (development).
 * Untuk production, ganti isi sendMail dengan SMTP/Resend/SES.
 */
export const outbox: Mail[] = [];

export async function sendMail(mail: Mail) {
  if (env.MAIL_LOG_FILE) appendFileSync(env.MAIL_LOG_FILE, JSON.stringify(mail) + "\n"); // untuk tes E2E
  if (env.NODE_ENV === "test") outbox.push(mail);
  else console.log(`\n[EMAIL] Kepada: ${mail.to}\nSubjek: ${mail.subject}\n${mail.text}\n`);
}
