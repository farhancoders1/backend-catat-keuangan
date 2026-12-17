import type { CategoryType } from "@prisma/client";

export const DEFAULT_CATEGORIES: { name: string; type: CategoryType; color: string; icon: string }[] = [
  { name: "Makan & Minum", type: "EXPENSE", color: "#F97316", icon: "utensils" },
  { name: "Transportasi", type: "EXPENSE", color: "#0EA5E9", icon: "car" },
  { name: "Belanja", type: "EXPENSE", color: "#EC4899", icon: "shopping-bag" },
  { name: "Tagihan & Utilitas", type: "EXPENSE", color: "#EAB308", icon: "receipt" },
  { name: "Tempat Tinggal", type: "EXPENSE", color: "#14B8A6", icon: "home" },
  { name: "Kesehatan", type: "EXPENSE", color: "#EF4444", icon: "heart-pulse" },
  { name: "Pendidikan", type: "EXPENSE", color: "#6366F1", icon: "graduation-cap" },
  { name: "Hiburan", type: "EXPENSE", color: "#A855F7", icon: "gamepad-2" },
  { name: "Hadiah & Donasi", type: "EXPENSE", color: "#22C55E", icon: "gift" },
  { name: "Lainnya", type: "EXPENSE", color: "#64748B", icon: "ellipsis" },
  { name: "Gaji", type: "INCOME", color: "#22C55E", icon: "wallet" },
  { name: "Bonus", type: "INCOME", color: "#14B8A6", icon: "badge-dollar-sign" },
  { name: "Usaha", type: "INCOME", color: "#0EA5E9", icon: "store" },
  { name: "Investasi", type: "INCOME", color: "#6366F1", icon: "trending-up" },
  { name: "Hadiah", type: "INCOME", color: "#EC4899", icon: "gift" },
  { name: "Lainnya", type: "INCOME", color: "#64748B", icon: "ellipsis" },
];
