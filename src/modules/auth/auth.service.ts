import argon2 from "argon2";
import { env } from "../../config/env";
import { badRequest, conflict, unauthorized } from "../../lib/errors";
import { sendMail } from "../../lib/mailer";
import { prisma } from "../../lib/prisma";
import { hashToken, newRefreshToken, signAccessToken } from "../../lib/tokens";
import { DEFAULT_CATEGORIES } from "../categories/default-categories";

const publicUser = (u: { id: string; email: string; name: string }) => ({
  id: u.id,
  email: u.email,
  name: u.name,
});

async function issueTokens(userId: string) {
  const refreshToken = newRefreshToken();
  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86_400_000),
    },
  });
  return { accessToken: signAccessToken(userId), refreshToken };
}

export async function register(input: { name: string; email: string; password: string }) {
  const exists = await prisma.user.findUnique({ where: { email: input.email } });
  if (exists) throw conflict("Email sudah terdaftar.");
  const passwordHash = await argon2.hash(input.password);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      categories: { create: DEFAULT_CATEGORIES },
    },
  });
  return { user: publicUser(user), ...(await issueTokens(user.id)) };
}

export async function login(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const ok = user && (await argon2.verify(user.passwordHash, input.password));
  if (!user || !ok) throw unauthorized("Email atau password salah.");
  return { user: publicUser(user), ...(await issueTokens(user.id)) };
}

/** Rotasi: token lama dicabut, token baru diterbitkan. */
export async function refresh(token: string | undefined) {
  if (!token) throw unauthorized();
  const row = await prisma.refreshToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row || row.revokedAt || row.expiresAt < new Date()) throw unauthorized("Sesi berakhir.");
  await prisma.refreshToken.update({ where: { id: row.id }, data: { revokedAt: new Date() } });
  return issueTokens(row.userId);
}

export async function logout(token: string | undefined) {
  if (!token) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(token), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  return publicUser(user);
}

export async function updateMe(userId: string, name: string) {
  return publicUser(await prisma.user.update({ where: { id: userId }, data: { name } }));
}

export async function changePassword(userId: string, current: string, next: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await argon2.verify(user.passwordHash, current))) throw unauthorized("Password saat ini salah.");
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: await argon2.hash(next) } });
  await prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
}

const RESET_TTL_MS = 60 * 60 * 1000;

/** Selalu sukses di sisi pemanggil agar email terdaftar tidak bisa ditebak. */
export async function forgotPassword(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;
  const token = newRefreshToken();
  await prisma.passwordResetToken.create({
    data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_TTL_MS) },
  });
  await sendMail({
    to: user.email,
    subject: "Atur ulang password Catat Keuangan",
    text: `Halo ${user.name},\n\nBuka tautan ini untuk mengatur ulang password (berlaku 1 jam):\n${env.APP_URL}/reset-password?token=${token}\n\nAbaikan email ini jika bukan Anda yang meminta.`,
  });
}

export async function resetPassword(token: string, newPassword: string) {
  const row = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row || row.usedAt || row.expiresAt < new Date()) throw badRequest("Tautan tidak valid atau sudah kedaluwarsa.");
  await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { passwordHash: await argon2.hash(newPassword) } }),
    prisma.passwordResetToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    prisma.refreshToken.updateMany({ where: { userId: row.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
}
