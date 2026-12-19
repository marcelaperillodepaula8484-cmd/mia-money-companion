export type AccountSubtype = "checking" | "savings" | "credit card";

export interface Account {
  id: string;
  name: string;
  officialName: string;
  type: "depository" | "credit";
  subtype: AccountSubtype;
  mask: string;
  currency: "USD";
  balances: {
    /** Depósito: saldo atual. Crédito: dívida atual. */
    current: number;
    /** Depósito: valor disponível. Crédito: crédito disponível. null = não informado. */
    available: number | null;
    limit: number | null;
  };
}

export type CategoryId =
  | "alimentacao"
  | "transporte"
  | "compras"
  | "lazer"
  | "moradia"
  | "saude"
  | "recebimentos"
  | "transferencia";

export interface Transaction {
  id: string;
  accountId: string;
  /** ISO yyyy-mm-dd */
  date: string;
  name: string;
  /** Convenção Plaid: positivo = saída, negativo = entrada. */
  amount: number;
  category: CategoryId;
  pending: boolean;
  simulated: true;
}
