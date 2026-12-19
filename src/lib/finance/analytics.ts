import type { Account, CategoryId, Transaction } from "./types";

export const SPENDING_CATEGORIES: CategoryId[] = [
  "alimentacao",
  "transporte",
  "compras",
  "lazer",
  "moradia",
  "saude",
];

export const CATEGORY_LABELS: Record<CategoryId, string> = {
  alimentacao: "Alimentação",
  transporte: "Transporte",
  compras: "Compras",
  lazer: "Lazer",
  moradia: "Moradia",
  saude: "Saúde",
  recebimentos: "Recebimentos",
  transferencia: "Transferência interna",
};

const round2 = (n: number) => Math.round(n * 100) / 100;
const sum = (values: number[]) => round2(values.reduce((a, b) => a + b, 0));

export const isInternalTransfer = (t: Transaction) => t.category === "transferencia";
/** Consumo: saída (positivo na Plaid) que não é transferência interna. */
export const isSpending = (t: Transaction) =>
  t.amount > 0 && t.category !== "transferencia" && t.category !== "recebimentos";
/** Entrada: negativo na Plaid, fora transferências internas. */
export const isIncome = (t: Transaction) => t.amount < 0 && !isInternalTransfer(t);

export interface BalanceOverview {
  /** Soma do disponível nas contas de depósito. */
  cashAvailable: number;
  cashCurrent: number;
  /** Soma das dívidas nos cartões. */
  debt: number;
  /** Limite de crédito ainda disponível: nunca entra como saldo. */
  creditAvailable: number;
  /** Cartões que não informam crédito disponível. */
  creditUnreported: string[];
}

export function balanceOverview(accounts: Account[]): BalanceOverview {
  const deposits = accounts.filter((a) => a.type === "depository");
  const credit = accounts.filter((a) => a.type === "credit");
  return {
    cashAvailable: sum(deposits.map((a) => a.balances.available ?? a.balances.current)),
    cashCurrent: sum(deposits.map((a) => a.balances.current)),
    debt: sum(credit.map((a) => a.balances.current)),
    creditAvailable: sum(credit.map((a) => a.balances.available ?? 0)),
    creditUnreported: credit.filter((a) => a.balances.available === null).map((a) => a.name),
  };
}

export interface TransactionFilter {
  start?: string | undefined;
  end?: string | undefined;
  accountId?: string | undefined;
  category?: CategoryId | undefined;
}

export function filterTransactions(txs: Transaction[], f: TransactionFilter): Transaction[] {
  return txs.filter(
    (t) =>
      (!f.start || t.date >= f.start) &&
      (!f.end || t.date <= f.end) &&
      (!f.accountId || t.accountId === f.accountId) &&
      (!f.category || t.category === f.category),
  );
}

export function sortByDateDesc(txs: Transaction[]): Transaction[] {
  return txs
    .map((t, i) => ({ t, i }))
    .sort((a, b) => (a.t.date === b.t.date ? a.i - b.i : a.t.date < b.t.date ? 1 : -1))
    .map(({ t }) => t);
}

export const recentTransactions = (txs: Transaction[], count = 5) =>
  sortByDateDesc(txs).slice(0, count);

export interface CategorySummary {
  category: CategoryId;
  /** Gastos confirmados. */
  total: number;
  count: number;
  /** Gastos pendentes, mostrados à parte. */
  pendingTotal: number;
  pendingCount: number;
  /** Fatia do total confirmado, de 0 a 1. */
  share: number;
}

export function summarizeByCategory(txs: Transaction[]): CategorySummary[] {
  const spending = txs.filter(isSpending);
  const grand = sum(spending.filter((t) => !t.pending).map((t) => t.amount));
  return SPENDING_CATEGORIES.map((category) => {
    const own = spending.filter((t) => t.category === category);
    const confirmed = own.filter((t) => !t.pending);
    const pending = own.filter((t) => t.pending);
    const total = sum(confirmed.map((t) => t.amount));
    return {
      category,
      total,
      count: confirmed.length,
      pendingTotal: sum(pending.map((t) => t.amount)),
      pendingCount: pending.length,
      share: grand > 0 ? total / grand : 0,
    };
  })
    .filter((c) => c.count + c.pendingCount > 0)
    .sort((a, b) => b.total - a.total);
}

export interface MovementSummary {
  income: number;
  spending: number;
  net: number;
  pendingSpending: number;
  pendingCount: number;
  internalTransfers: number;
  transactionCount: number;
}

export function movementSummary(txs: Transaction[]): MovementSummary {
  const confirmed = txs.filter((t) => !t.pending);
  const pending = txs.filter((t) => t.pending && isSpending(t));
  const income = sum(confirmed.filter(isIncome).map((t) => -t.amount));
  const spending = sum(confirmed.filter(isSpending).map((t) => t.amount));
  return {
    income,
    spending,
    net: round2(income - spending),
    pendingSpending: sum(pending.map((t) => t.amount)),
    pendingCount: pending.length,
    internalTransfers: txs.filter(isInternalTransfer).length,
    transactionCount: txs.length,
  };
}

/** Maior gasto confirmado (transferências internas não contam). */
export function largestExpense(txs: Transaction[]): Transaction | null {
  let best: Transaction | null = null;
  for (const t of txs) {
    if (!isSpending(t) || t.pending) continue;
    if (!best || t.amount > best.amount) best = t;
  }
  return best;
}

/** Menor gasto confirmado (transferências internas não contam). */
export function smallestExpense(txs: Transaction[]): Transaction | null {
  let best: Transaction | null = null;
  for (const t of txs) {
    if (!isSpending(t) || t.pending) continue;
    if (!best || t.amount < best.amount) best = t;
  }
  return best;
}

export interface SpendingInsights {
  topCategory: CategorySummary | null;
  mostFrequent: CategorySummary | null;
  averagePurchase: number;
  purchaseCount: number;
  totalSpending: number;
}

/** Os três padrões de gastos, calculados só com compras confirmadas. */
export function spendingInsights(txs: Transaction[]): SpendingInsights {
  const cats = summarizeByCategory(txs).filter((c) => c.count > 0);
  const purchaseCount = cats.reduce((n, c) => n + c.count, 0);
  const totalSpending = sum(cats.map((c) => c.total));
  const byFrequency = [...cats].sort((a, b) => b.count - a.count || b.total - a.total);
  return {
    topCategory: cats[0] ?? null,
    mostFrequent: byFrequency[0] ?? null,
    averagePurchase: purchaseCount > 0 ? round2(totalSpending / purchaseCount) : 0,
    purchaseCount,
    totalSpending,
  };
}
