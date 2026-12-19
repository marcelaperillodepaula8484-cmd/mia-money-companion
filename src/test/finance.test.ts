import { describe, expect, it } from "vitest";

import {
  balanceOverview,
  largestExpense,
  movementSummary,
  recentTransactions,
  spendingInsights,
  summarizeByCategory,
} from "@/lib/finance/analytics";
import { localSampleSource } from "@/lib/finance/data-source";
import { answerQuestion } from "@/lib/finance/mia";
import { SAMPLE_ACCOUNTS, SAMPLE_TRANSACTIONS } from "@/lib/finance/sample-data";

describe("regras financeiras do MBank", () => {
  it("separa dinheiro disponível, dívidas e limite de crédito", () => {
    const o = balanceOverview(SAMPLE_ACCOUNTS);
    expect(o.cashAvailable).toBe(300); // 100 + 200, sem limite de crédito
    expect(o.cashCurrent).toBe(320);
    expect(o.debt).toBe(5430); // 410 + 5.020
    expect(o.creditAvailable).toBe(4980);
    expect(o.creditUnreported).toEqual(["Plaid Credit Card"]);
  });

  it("não conta transferências internas como consumo nem como entrada", () => {
    const s = movementSummary(SAMPLE_TRANSACTIONS);
    expect(s.spending).toBe(2052.31);
    expect(s.income).toBe(4004.22);
    expect(s.internalTransfers).toBe(4);
    expect(summarizeByCategory(SAMPLE_TRANSACTIONS).map((c) => c.category)).not.toContain(
      "transferencia",
    );
  });

  it("separa pendentes das confirmadas", () => {
    const food = summarizeByCategory(SAMPLE_TRANSACTIONS).find((c) => c.category === "alimentacao");
    expect(food?.total).toBe(187.42);
    expect(food?.count).toBe(5);
    expect(food?.pendingTotal).toBe(4.33);
    expect(movementSummary(SAMPLE_TRANSACTIONS).pendingSpending).toBe(10.66);
  });

  it("mostra as cinco transações mais recentes", () => {
    expect(recentTransactions(SAMPLE_TRANSACTIONS).map((t) => t.name)).toEqual([
      "Uber",
      "Starbucks",
      "McDonald's",
      "Netflix",
      "Whole Foods Market",
    ]);
  });

  it("encontra o maior gasto confirmado", () => {
    const top = largestExpense(SAMPLE_TRANSACTIONS);
    expect(top?.name).toBe("Aluguel");
    expect(top?.amount).toBe(950);
  });

  it("calcula os três padrões de gastos", () => {
    const i = spendingInsights(SAMPLE_TRANSACTIONS);
    expect(i.topCategory?.category).toBe("moradia");
    expect(i.topCategory?.total).toBe(1096.13);
    expect(i.mostFrequent?.category).toBe("alimentacao");
    expect(i.averagePurchase).toBe(102.62); // 2.052,31 / 20 compras
  });
});

describe("respostas da Mia", () => {
  it("responde quanto foi gasto com alimentação a partir da amostra", async () => {
    const reply = await answerQuestion("Quanto gastei com alimentação?", localSampleSource);
    expect(reply.text).toContain("US$ 187,42");
    expect(reply.text).toContain("US$ 4,33");
  });

  it("recusa pagamentos e transferências", async () => {
    const reply = await answerQuestion("Quero transferir 50 dólares", localSampleSource);
    expect(reply.text).toContain("não estão disponíveis");
    expect(reply.blocks).toHaveLength(0);
  });

  it("filtra transações por período e conta", async () => {
    const reply = await answerQuestion(
      "Transações da conta corrente nos últimos 7 dias",
      localSampleSource,
    );
    const block = reply.blocks[0];
    expect(block?.type).toBe("transactions");
    if (block?.type === "transactions") {
      expect(block.items.map((t) => t.name)).toEqual([
        "McDonald's",
        "Whole Foods Market",
        "Transferência para Plaid Saving",
      ]);
    }
  });
});
