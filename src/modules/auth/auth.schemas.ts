import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(80),
  email: z.string().trim().toLowerCase().email("Email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter").max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

export const updateProfileSchema = z.object({ name: z.string().trim().min(1).max(80) });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, "Password minimal 8 karakter").max(128),
});

export const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email("Email tidak valid") });
export const resetSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8, "Password minimal 8 karakter").max(128),
});
