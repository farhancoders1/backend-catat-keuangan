import argon2 from "argon2";
import { PrismaClient } from "@prisma/client";
import { DEFAULT_CATEGORIES } from "../src/modules/categories/default-categories";

const prisma = new PrismaClient();

/** Akun demo untuk pengembangan lokal. JANGAN dipakai di production. */
async function main() {
  const email = "demo@catatkeuangan.test";
  if (await prisma.user.findUnique({ where: { email } })) return console.log("Seed: akun demo sudah ada.");
  const user = await prisma.user.create({
    data: {
      email,
      name: "Akun Demo",
      passwordHash: await argon2.hash("demo12345"),
      categories: { create: DEFAULT_CATEGORIES },
      wallets: { create: [{ name: "Tunai", type: "CASH", initialBalance: "500000" }, { name: "BCA", type: "BANK", initialBalance: "5000000" }] },
    },
  });
  console.log(`Seed: akun demo dibuat (${user.email} / demo12345).`);
}

main().finally(() => prisma.$disconnect());
