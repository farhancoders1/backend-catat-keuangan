import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middlewares/error";
import { authRouter, meRouter } from "./modules/auth/auth.routes";
import { budgetsRouter } from "./modules/budgets/budgets.routes";
import { categoriesRouter } from "./modules/categories/categories.routes";
import { exportRouter, importRouter } from "./modules/data-transfer/data-transfer.routes";
import { reportsRouter } from "./modules/reports/reports.routes";
import { transactionsRouter } from "./modules/transactions/transactions.routes";
import { walletsRouter } from "./modules/wallets/wallets.routes";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN.split(","), credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  const api = express.Router();
  api.use("/auth", authRouter);
  api.use("/me", meRouter);
  api.use("/wallets", walletsRouter);
  api.use("/categories", categoriesRouter);
  api.use("/transactions", transactionsRouter);
  api.use("/budgets", budgetsRouter);
  api.use("/reports", reportsRouter);
  api.use("/import", importRouter);
  api.use("/export", exportRouter);
  app.use("/api/v1", api);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
