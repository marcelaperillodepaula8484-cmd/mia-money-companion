import type {
  BalanceOverview,
  CategorySummary,
  MovementSummary,
  SpendingInsights,
} from "./analytics";
import type { Account, Transaction } from "./types";

export type TransactionItem = Transaction & { accountName: string };

export type Block =
  | { type: "accounts"; accounts: Account[] }
  | { type: "balances"; overview: BalanceOverview; accounts: Account[] }
  | { type: "transactions"; title: string; items: TransactionItem[] }
  | { type: "categories"; title: string; rows: CategorySummary[] }
  | { type: "summary"; title: string; summary: MovementSummary }
  | { type: "highlight"; label: string; value: string; detail: string }
  | { type: "insights"; insights: SpendingInsights };

export interface MiaReply {
  text: string;
  blocks: Block[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "mia";
  text: string;
  blocks: Block[];
  /** Resposta de erro: guarda a pergunta para tentar de novo. */
  retry?: string;
}

export interface Conversation {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
}
