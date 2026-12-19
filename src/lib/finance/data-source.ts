import { SAMPLE_ACCOUNTS, SAMPLE_TRANSACTIONS } from "./sample-data";
import type { Account, Transaction } from "./types";

export interface TransactionsRequest {
  startDate: string;
  endDate: string;
}

/**
 * Contrato único de acesso aos dados financeiros.
 *
 * Etapa 1 (atual): `localSampleSource`, com dados fictícios em memória.
 * Etapa futura: uma implementação "plaid-sandbox" que chama funções de servidor,
 * que por sua vez chamam POST /accounts/get e POST /transactions/get da Plaid.
 * As chaves ficam apenas no servidor; a interface não muda.
 */
export interface FinanceDataSource {
  readonly kind: "local-sample" | "plaid-sandbox";
  /** Espelha POST /accounts/get */
  getAccounts(): Promise<Account[]>;
  /** Espelha POST /transactions/get */
  getTransactions(request: TransactionsRequest): Promise<Transaction[]>;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const localSampleSource: FinanceDataSource = {
  kind: "local-sample",
  async getAccounts() {
    await wait(350);
    return SAMPLE_ACCOUNTS;
  },
  async getTransactions({ startDate, endDate }) {
    await wait(350);
    return SAMPLE_TRANSACTIONS.filter((t) => t.date >= startDate && t.date <= endDate);
  },
};

/** Fonte ativa do app. Trocar aqui quando a integração existir. */
export const financeSource: FinanceDataSource = localSampleSource;
