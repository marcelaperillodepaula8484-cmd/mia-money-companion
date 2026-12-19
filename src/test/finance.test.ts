import { describe, expect, it } from "vitest";

import {
  balanceOverview,
  largestExpense,
  movementSummary,
  recentTransactions,
  smallestExpense,
  spendingInsights,
  summarizeByCategory,
} from "@/lib/finance/analytics";
import { localSampleSource } from "@/lib/finance/data-source";
import { SUGGESTIONS, answerQuestion } from "@/lib/finance/mia";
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

  it("encontra o menor gasto confirmado, ignorando pendentes", () => {
    const low = smallestExpense(SAMPLE_TRANSACTIONS);
    expect(low?.name).toBe("Uber");
    expect(low?.amount).toBe(5.4); // Starbucks de 4,33 está pendente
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

  it("responde a todas as sugestões clicáveis com dados da amostra", async () => {
    for (const suggestion of SUGGESTIONS) {
      const reply = await answerQuestion(suggestion, localSampleSource);
      expect(reply.blocks.length, suggestion).toBeGreaterThan(0);
      expect(reply.text, suggestion).not.toContain("Ainda não sei responder");
    }
  });

  it("separa disponível, dívida e crédito ao consultar saldos", async () => {
    const reply = await answerQuestion("Consultar meus saldos", localSampleSource);
    expect(reply.text).toContain("US$ 300,00"); // nunca 300 + 4.980 de limite
    expect(reply.text).toContain("US$ 5.430,00");
    expect(reply.text).not.toContain("5.280");
    const limit = await answerQuestion("Qual meu limite de crédito?", localSampleSource);
    expect(limit.text).toContain("US$ 4.980,00");
    expect(limit.text).toContain("não é saldo");
    expect(limit.text).toContain("Plaid Credit Card não informa");
  });

  it("não inventa resposta para perguntas fora dos dados", async () => {
    for (const question of [
      "Qual a previsão do tempo?",
      "Devo investir em ações?",
      "Me empresta dinheiro",
      "Qual a cotação do dólar?",
    ]) {
      const reply = await answerQuestion(question, localSampleSource);
      expect(reply.text, question).toContain("prefiro não inventar");
      expect(reply.blocks, question).toHaveLength(0);
    }
  });

  it("avisa quando o período pedido está fora da amostra", async () => {
    const reply = await answerQuestion("Quanto gastei em janeiro?", localSampleSource);
    expect(reply.text).toContain("Não encontrei transações em janeiro de 2026");
    expect(reply.blocks).toHaveLength(0);
  });

  it("entende hoje, datas e quantidade de transações", async () => {
    const today = await answerQuestion("Quanto gastei hoje?", localSampleSource);
    expect(today.text).toContain("Hoje (25/09/2026)");
    expect(today.text).toContain("saíram **US$ 0,00**"); // só há pendentes em 25/09
    expect(today.text).toContain("US$ 10,66");

    const range = await answerQuestion("Transações de 20/09 a 22/09", localSampleSource);
    const block = range.blocks[0];
    expect(block?.type === "transactions" ? block.items.length : 0).toBe(4);

    const three = await answerQuestion("Minhas últimas 3 transações", localSampleSource);
    const recent = three.blocks[0];
    expect(recent?.type === "transactions" ? recent.items.length : 0).toBe(3);
  });

  it("soma os gastos de um estabelecimento, com pendentes à parte", async () => {
    const reply = await answerQuestion("Quanto gastei no Uber?", localSampleSource);
    expect(reply.text).toContain("US$ 5,40");
    expect(reply.text).toContain("US$ 6,33");
  });

  it("não pede senha nem credenciais", async () => {
    const reply = await answerQuestion("Qual é a minha senha do banco?", localSampleSource);
    expect(reply.text).toContain("Não preciso de senhas");
  });
});
