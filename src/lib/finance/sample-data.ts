import type { Account, Transaction } from "./types";

/** Data de referência da demonstração (hoje, para a Mia). */
export const REFERENCE_DATE = "2026-09-25";
export const SAMPLE_START = "2026-08-27";

/** Contas de exemplo da Plaid Sandbox. */
export const SAMPLE_ACCOUNTS: Account[] = [
  {
    id: "acc-checking",
    name: "Plaid Checking",
    officialName: "Plaid Gold Standard 0% Interest Checking",
    type: "depository",
    subtype: "checking",
    mask: "0000",
    currency: "USD",
    balances: { current: 110, available: 100, limit: null },
  },
  {
    id: "acc-saving",
    name: "Plaid Saving",
    officialName: "Plaid Silver Standard 0.1% Interest Saving",
    type: "depository",
    subtype: "savings",
    mask: "1111",
    currency: "USD",
    balances: { current: 210, available: 200, limit: null },
  },
  {
    id: "acc-credit",
    name: "Plaid Credit Card",
    officialName: "Plaid Diamond 12.5% APR Interest Credit Card",
    type: "credit",
    subtype: "credit card",
    mask: "3333",
    currency: "USD",
    balances: { current: 410, available: null, limit: null },
  },
  {
    id: "acc-business",
    name: "Plaid Business Credit Card",
    officialName: "Plaid Platinum Small Business Credit Card",
    type: "credit",
    subtype: "credit card",
    mask: "9999",
    currency: "USD",
    balances: { current: 5020, available: 4980, limit: 10000 },
  },
];

type Row = [
  date: string,
  name: string,
  amount: number,
  category: Transaction["category"],
  accountId: string,
  pending?: boolean,
];

/** Transações simuladas (não vêm de nenhuma API). Mais recentes primeiro. */
const ROWS: Row[] = [
  ["2026-09-25", "Uber", 6.33, "transporte", "acc-credit", true],
  ["2026-09-25", "Starbucks", 4.33, "alimentacao", "acc-credit", true],
  ["2026-09-24", "McDonald's", 12.0, "alimentacao", "acc-checking"],
  ["2026-09-23", "Netflix", 15.49, "lazer", "acc-credit"],
  ["2026-09-22", "Whole Foods Market", 89.4, "alimentacao", "acc-checking"],
  ["2026-09-21", "Transferência para Plaid Saving", 25.0, "transferencia", "acc-checking"],
  ["2026-09-21", "Transferência de Plaid Checking", -25.0, "transferencia", "acc-saving"],
  ["2026-09-20", "CVS Pharmacy", 23.75, "saude", "acc-credit"],
  ["2026-09-19", "Amazon", 64.99, "compras", "acc-credit"],
  ["2026-09-18", "Touchstone Climbing", 78.5, "lazer", "acc-credit"],
  ["2026-09-17", "Shell", 41.2, "transporte", "acc-checking"],
  ["2026-09-15", "Gusto Payroll", -1850.0, "recebimentos", "acc-checking"],
  ["2026-09-14", "Chipotle", 14.85, "alimentacao", "acc-credit"],
  ["2026-09-12", "Uber", 5.4, "transporte", "acc-credit"],
  ["2026-09-11", "United Airlines", 320.0, "transporte", "acc-business"],
  ["2026-09-10", "City Electric Utility", 86.14, "moradia", "acc-checking"],
  ["2026-09-09", "Pagamento da fatura Plaid Credit Card", 150.0, "transferencia", "acc-checking"],
  ["2026-09-09", "Pagamento recebido", -150.0, "transferencia", "acc-credit"],
  ["2026-09-08", "SparkFun", 89.4, "compras", "acc-business"],
  ["2026-09-07", "Pagamento freelance", -300.0, "recebimentos", "acc-checking"],
  ["2026-09-06", "AMC Theatres", 28.0, "lazer", "acc-credit"],
  ["2026-09-05", "Trader Joe's", 54.27, "alimentacao", "acc-checking"],
  ["2026-09-03", "Comcast Internet", 59.99, "moradia", "acc-checking"],
  ["2026-09-01", "Aluguel", 950.0, "moradia", "acc-checking"],
  ["2026-09-01", "Juros da poupança", -4.22, "recebimentos", "acc-saving"],
  ["2026-08-31", "Gusto Payroll", -1850.0, "recebimentos", "acc-checking"],
  ["2026-08-30", "Walgreens", 17.6, "saude", "acc-credit"],
  ["2026-08-29", "Target", 73.18, "compras", "acc-credit"],
  ["2026-08-28", "Lyft", 11.25, "transporte", "acc-credit"],
  ["2026-08-27", "Sweetgreen", 16.9, "alimentacao", "acc-credit"],
];

export const SAMPLE_TRANSACTIONS: Transaction[] = ROWS.map(
  ([date, name, amount, category, accountId, pending], i) => ({
    id: `sim-${String(i + 1).padStart(3, "0")}`,
    accountId,
    date,
    name,
    amount,
    category,
    pending: pending ?? false,
    simulated: true,
  }),
);
