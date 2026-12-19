import {
  ArrowLeftRight,
  Car,
  Film,
  HeartPulse,
  Home,
  ShoppingBag,
  TrendingUp,
  Utensils,
  type LucideIcon,
} from "lucide-react";

import type { CategoryId } from "@/lib/finance/types";

export const CATEGORY_META: Record<CategoryId, { icon: LucideIcon; color: string }> = {
  moradia: { icon: Home, color: "var(--chart-1)" },
  transporte: { icon: Car, color: "var(--chart-2)" },
  compras: { icon: ShoppingBag, color: "var(--chart-3)" },
  alimentacao: { icon: Utensils, color: "var(--chart-4)" },
  lazer: { icon: Film, color: "var(--chart-5)" },
  saude: { icon: HeartPulse, color: "var(--chart-6)" },
  recebimentos: { icon: TrendingUp, color: "var(--primary-glow)" },
  transferencia: { icon: ArrowLeftRight, color: "var(--muted-foreground)" },
};
