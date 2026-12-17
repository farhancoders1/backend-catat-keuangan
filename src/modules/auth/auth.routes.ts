import { Router, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import { env } from "../../config/env";
import { asyncHandler } from "../../lib/async-handler";
import { requireAuth } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";
import * as svc from "./auth.service";
import { changePasswordSchema, forgotSchema, loginSchema, registerSchema, resetSchema, updateProfileSchema } from "./auth.schemas";

const COOKIE = "rt";
const cookieOpts = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: env.NODE_ENV === "production",
  path: "/api/v1/auth",
  maxAge: env.REFRESH_TOKEN_TTL_DAYS * 86_400_000,
};
const setRefresh = (res: Response, token: string) => res.cookie(COOKIE, token, cookieOpts);

const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: env.NODE_ENV === "test" ? 1000 : env.AUTH_RATE_LIMIT,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Terlalu banyak percobaan. Coba lagi nanti." } },
});

export const authRouter = Router();

authRouter.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { refreshToken, ...rest } = await svc.register(req.body);
    setRefresh(res, refreshToken);
    res.status(201).json({ data: rest });
  }),
);

authRouter.post(
  "/login",
  authLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { refreshToken, ...rest } = await svc.login(req.body);
    setRefresh(res, refreshToken);
    res.json({ data: rest });
  }),
);

authRouter.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    const { accessToken, refreshToken } = await svc.refresh(req.cookies?.[COOKIE]);
    setRefresh(res, refreshToken);
    res.json({ data: { accessToken } });
  }),
);

authRouter.post(
  "/logout",
  asyncHandler(async (req, res) => {
    await svc.logout(req.cookies?.[COOKIE]);
    res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined });
    res.status(204).end();
  }),
);

authRouter.post(
  "/forgot-password",
  authLimiter,
  validate(forgotSchema),
  asyncHandler(async (req, res) => {
    await svc.forgotPassword(req.body.email);
    res.json({ data: { message: "Jika email terdaftar, tautan pengaturan ulang telah dikirim." } });
  }),
);

authRouter.post(
  "/reset-password",
  authLimiter,
  validate(resetSchema),
  asyncHandler(async (req, res) => {
    await svc.resetPassword(req.body.token, req.body.password);
    res.status(204).end();
  }),
);

export const meRouter = Router();
meRouter.use(requireAuth);
meRouter.get("/", asyncHandler(async (req, res) => res.json({ data: await svc.getMe(req.userId) })));
meRouter.patch(
  "/",
  validate(updateProfileSchema),
  asyncHandler(async (req, res) => res.json({ data: await svc.updateMe(req.userId, req.body.name) })),
);
meRouter.patch(
  "/password",
  validate(changePasswordSchema),
  asyncHandler(async (req, res) => {
    await svc.changePassword(req.userId, req.body.currentPassword, req.body.newPassword);
    res.status(204).end();
  }),
);
