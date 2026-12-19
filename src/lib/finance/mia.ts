import {
  CATEGORY_LABELS,
  balanceOverview,
  filterTransactions,
  isIncome,
  largestExpense,
  movementSummary,
  recentTransactions,
  sortByDateDesc,
  spendingInsights,
  summarizeByCategory,
} from "./analytics";
import type { Block, MiaReply, TransactionItem } from "./chat-types";
import type { FinanceDataSource } from "./data-source";
import { addDays, formatDate, formatPercent, formatShortDate, formatUSD } from "./format";
import { REFERENCE_DATE, SAMPLE_START } from "./sample-data";
import type { Account, CategoryId, Transaction } from "./types";

export const GREETING =
  "Olá! Sou a Mia, sua assistente financeira do MBank.\nO que você quer entender sobre suas finanças hoje?";

export const SUGGESTIONS = [
  "Mostrar minhas contas",
  "Consultar meus saldos",
  "Ver minhas últimas transações",
  "Quanto gastei com alimentação?",
  "Resumir minhas movimentações",
  "Qual foi meu maior gasto?",
  "Mostrar meus gastos por categoria",
  "Analisar meus padrões de gastos",
];

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

interface Period {
  start: string;
  end: string;
  label: string;
}

const FULL_PERIOD: Period = {
  start: SAMPLE_START,
  end: REFERENCE_DATE,
  label: `nos últimos 30 dias (${formatShortDate(SAMPLE_START)} a ${formatDate(REFERENCE_DATE)})`,
};

export function parsePeriod(q: string): Period {
  const days = /ultim[oa]s?\s+(\d{1,3})\s+dias/.exec(q);
  if (days?.[1]) {
    const n = Math.max(1, Number(days[1]));
    return {
      start: addDays(REFERENCE_DATE, -(n - 1)),
      end: REFERENCE_DATE,
      label: `nos últimos ${n} dias`,
    };
  }
  if (/\bontem\b/.test(q)) {
    const day = addDays(REFERENCE_DATE, -1);
    return { start: day, end: day, label: `ontem (${formatDate(day)})` };
  }
  if (/\bhoje\b/.test(q) && !/hoje\?*$/.test(q.trim())) {
    return { start: REFERENCE_DATE, end: REFERENCE_DATE, label: `hoje (${formatDate(REFERENCE_DATE)})` };
  }
  if (/semana/.test(q)) {
    return { start: addDays(REFERENCE_DATE, -6), end: REFERENCE_DATE, label: "nos últimos 7 dias" };
  }
  if (/mes passado|agosto/.test(q)) {
    return { start: "2026-08-01", end: "2026-08-31", label: "em agosto de 2026" };
  }
  if (/(este|neste|nesse|esse) mes|mes atual|setembro/.test(q)) {
    return { start: "2026-09-01", end: REFERENCE_DATE, label: "em setembro de 2026 (até 25/09)" };
  }
  return FULL_PERIOD;
}

const CATEGORY_KEYWORDS: [CategoryId, RegExp][] = [
  ["alimentacao", /alimenta|comida|restaurante|mercado|lanche|cafe/],
  ["transporte", /transporte|uber|lyft|combustivel|gasolina|passagem/],
  ["compras", /\bcompras\b|shopping|\blojas?\b/],
  ["lazer", /lazer|entretenimento|diversao|cinema|streaming/],
  ["moradia", /moradia|aluguel|\bcasa\b|energia|internet/],
  ["saude", /saude|farmacia|medic/],
];

function parseCategory(q: string): CategoryId | undefined {
  return CATEGORY_KEYWORDS.find(([, re]) => re.test(q))?.[0];
}

function parseAccount(q: string, accounts: Account[]): Account | undefined {
  const byId = (id: string) => accounts.find((a) => a.id === id);
  if (/business|empresarial|empresa/.test(q)) return byId("acc-business");
  if (/saving|poupanca/.test(q)) return byId("acc-saving");
  if (/checking|corrente/.test(q)) return byId("acc-checking");
  if (/credit card|cartao/.test(q)) return byId("acc-credit");
  return undefined;
}

const withAccountNames = (txs: Transaction[], accounts: Account[]): TransactionItem[] =>
  txs.map((t) => ({
    ...t,
    accountName: accounts.find((a) => a.id === t.accountId)?.name ?? "Conta",
  }));

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const HELP =
  "Posso mostrar suas **contas**, **saldos**, **transações** por período ou conta, **gastos por categoria**, um **resumo das movimentações** e uma **análise dos seus padrões de gastos**. Tudo é calculado sobre a amostra fictícia desta demonstração.";

/**
 * Respostas simuladas da Mia (Etapa 1): identifica a intenção por palavras-chave
 * e calcula tudo a partir dos registros devolvidos pela fonte de dados.
 */
export async function answerQuestion(
  question: string,
  source: FinanceDataSource,
): Promise<MiaReply> {
  const q = normalize(question);

  if (
    /\b(transferir|transfira|pagar|pague|enviar dinheiro|mandar dinheiro)\b|fazer (um |uma )?(pix|transferencia|pagamento|ted)|\bpix\b/.test(
      q,
    )
  ) {
    return {
      text: "Nesta demonstração eu só **consulto e explico** dados fictícios. Pagamentos e transferências não estão disponíveis.\n\nPosso mostrar seus saldos ou suas últimas transações, se quiser.",
      blocks: [],
    };
  }
  if (/senha|credencia|conectar (meu|o) banco|login do banco/.test(q)) {
    return {
      text: "Não preciso de senhas nem de dados do seu banco, e peço que você não envie. O MBank é uma demonstração com **dados fictícios**, sem conexão com contas reais.",
      blocks: [],
    };
  }

  const period = parsePeriod(q);
  const [accounts, periodTxs] = await Promise.all([
    source.getAccounts(),
    source.getTransactions({ startDate: period.start, endDate: period.end }),
  ]);
  const account = parseAccount(q, accounts);
  const category = parseCategory(q);
  const txs = filterTransactions(periodTxs, { accountId: account?.id });
  const scope = account ? `${period.label}, na conta ${account.name}` : period.label;

  if (txs.length === 0 && /gast|despes|transac|extrato|lancament|resum|moviment|categoria|padr|analis|maior/.test(q)) {
    return {
      text: `Não encontrei transações ${scope} na amostra. Tente um período maior, como "últimos 30 dias".`,
      blocks: [],
    };
  }

  // Padrões de gastos
  if (/padr|analis|insight|habito/.test(q)) {
    const insights = spendingInsights(txs);
    if (!insights.topCategory || !insights.mostFrequent) {
      return { text: `Não há compras confirmadas ${scope} para analisar.`, blocks: [] };
    }
    return {
      text: `Analisei ${plural(insights.purchaseCount, "compra confirmada", "compras confirmadas")} ${scope}, somando **${formatUSD(insights.totalSpending)}**. Estes são os três padrões que mais chamam atenção:`,
      blocks: [{ type: "insights", insights }],
    };
  }

  // Maior gasto
  if (/maior(es)? (gasto|despesa|compra)/.test(q)) {
    const top = largestExpense(txs);
    if (!top) return { text: `Não encontrei gastos confirmados ${scope}.`, blocks: [] };
    const [item] = withAccountNames([top], accounts);
    return {
      text: `Seu maior gasto ${scope} foi **${top.name}**, de **${formatUSD(top.amount)}**, em ${formatDate(top.date)}. Transferências entre suas contas não entram nessa conta.`,
      blocks: [
        {
          type: "highlight",
          label: "Maior gasto",
          value: formatUSD(top.amount),
          detail: `${top.name} · ${CATEGORY_LABELS[top.category]} · ${item?.accountName ?? ""} · ${formatDate(top.date)}`,
        },
      ],
    };
  }

  // Gasto em uma categoria
  if (category && /gast|quanto|despes|transac|compr|mostr|ver\b/.test(q)) {
    const own = filterTransactions(txs, { category });
    const row = summarizeByCategory(own)[0];
    const label = CATEGORY_LABELS[category].toLowerCase();
    if (!row) return { text: `Não encontrei gastos com ${label} ${scope}.`, blocks: [] };
    const pendingNote =
      row.pendingCount > 0
        ? ` Há ainda **${formatUSD(row.pendingTotal)}** em ${plural(row.pendingCount, "compra pendente", "compras pendentes")}, que mostro à parte.`
        : "";
    const blocks: Block[] = [
      {
        type: "highlight",
        label: `${CATEGORY_LABELS[category]} · confirmado`,
        value: formatUSD(row.total),
        detail: `${plural(row.count, "compra", "compras")} ${scope}`,
      },
      {
        type: "transactions",
        title: `Transações de ${label}`,
        items: withAccountNames(sortByDateDesc(own), accounts),
      },
    ];
    return {
      text: `Você gastou **${formatUSD(row.total)}** com ${label} ${scope}, em ${plural(row.count, "compra confirmada", "compras confirmadas")}.${pendingNote}`,
      blocks,
    };
  }

  // Gastos por categoria
  if (/categoria|grafico/.test(q)) {
    const rows = summarizeByCategory(txs);
    const top = rows[0];
    if (!top) return { text: `Não encontrei gastos ${scope}.`, blocks: [] };
    return {
      text: `Aqui estão seus gastos confirmados por categoria ${scope}. **${CATEGORY_LABELS[top.category]}** lidera, com ${formatUSD(top.total)} (${formatPercent(top.share)} do total).`,
      blocks: [{ type: "categories", title: "Gastos por categoria", rows }],
    };
  }

  // Últimas transações
  if (/ultim|recent/.test(q) && !/ultim[oa]s?\s+\d+\s+dias/.test(q)) {
    const recent = recentTransactions(txs, 5);
    const pending = recent.filter((t) => t.pending).length;
    return {
      text: `Estas são suas ${recent.length} transações mais recentes${account ? ` na conta ${account.name}` : ""}.${pending > 0 ? ` ${plural(pending, "delas ainda está pendente", "delas ainda estão pendentes")}.` : ""}`,
      blocks: [
        {
          type: "transactions",
          title: "Transações mais recentes",
          items: withAccountNames(recent, accounts),
        },
      ],
    };
  }

  // Resumo das movimentações
  if (/resum|moviment|gast|despes/.test(q)) {
    const summary = movementSummary(txs);
    const rows = summarizeByCategory(txs);
    const notes: string[] = [];
    if (summary.pendingCount > 0) {
      notes.push(
        `${formatUSD(summary.pendingSpending)} em ${plural(summary.pendingCount, "compra pendente", "compras pendentes")} ficaram de fora dos totais`,
      );
    }
    if (summary.internalTransfers > 0) {
      notes.push("transferências entre suas contas não contam como consumo");
    }
    const blocks: Block[] = [{ type: "summary", title: "Resumo das movimentações", summary }];
    if (rows.length > 0) blocks.push({ type: "categories", title: "Para onde foi o dinheiro", rows });
    return {
      text: `${scope.charAt(0).toUpperCase()}${scope.slice(1)}, entraram **${formatUSD(summary.income)}** e saíram **${formatUSD(summary.spending)}** em gastos confirmados.${notes.length > 0 ? `\n\nObservação: ${notes.join("; ")}.` : ""}`,
      blocks,
    };
  }

  // Recebimentos
  if (/receb|entrada|salario|renda|ganhei/.test(q)) {
    const income = sortByDateDesc(txs.filter(isIncome));
    if (income.length === 0) return { text: `Não encontrei recebimentos ${scope}.`, blocks: [] };
    const total = movementSummary(txs).income;
    return {
      text: `Você recebeu **${formatUSD(total)}** ${scope}, em ${plural(income.length, "lançamento", "lançamentos")}.`,
      blocks: [
        { type: "transactions", title: "Recebimentos", items: withAccountNames(income, accounts) },
      ],
    };
  }

  // Pendentes
  if (/pendente/.test(q)) {
    const pending = sortByDateDesc(txs.filter((t) => t.pending));
    if (pending.length === 0) return { text: `Não há transações pendentes ${scope}.`, blocks: [] };
    return {
      text: `Há ${plural(pending.length, "transação pendente", "transações pendentes")} ${scope}. Elas ainda podem mudar de valor até serem confirmadas.`,
      blocks: [
        {
          type: "transactions",
          title: "Transações pendentes",
          items: withAccountNames(pending, accounts),
        },
      ],
    };
  }

  // Lista de transações por período e conta
  if (/transac|extrato|lancament/.test(q)) {
    const list = sortByDateDesc(txs);
    return {
      text: `Encontrei ${plural(list.length, "transação", "transações")} ${scope}. Pendentes e confirmadas aparecem separadas.`,
      blocks: [
        {
          type: "transactions",
          title: account ? `Transações · ${account.name}` : "Transações",
          items: withAccountNames(list, accounts),
        },
      ],
    };
  }

  // Saldos
  if (/saldo|disponivel|divida|devo|limite|quanto tenho|dinheiro/.test(q)) {
    const shown = account ? [account] : accounts;
    const overview = balanceOverview(shown);
    const parts: string[] = [];
    if (shown.some((a) => a.type === "depository")) {
      parts.push(`Você tem **${formatUSD(overview.cashAvailable)}** disponíveis`);
    }
    if (shown.some((a) => a.type === "credit")) {
      parts.push(
        `${parts.length > 0 ? "deve" : "Você deve"} **${formatUSD(overview.debt)}** nos cartões`,
      );
    }
    const limitNote = shown.some((a) => a.type === "credit")
      ? " O limite de crédito aparece separado porque não é dinheiro seu."
      : "";
    return {
      text: `${parts.join(" e ")}.${limitNote}`,
      blocks: [{ type: "balances", overview, accounts: shown }],
    };
  }

  // Contas
  if (/conta/.test(q)) {
    const deposits = accounts.filter((a) => a.type === "depository").length;
    return {
      text: `Você tem ${plural(accounts.length, "conta", "contas")} nesta demonstração: ${deposits} de depósito e ${accounts.length - deposits} de crédito, todas em dólar (USD).`,
      blocks: [{ type: "accounts", accounts }],
    };
  }

  if (/^(oi|ola|bom dia|boa tarde|boa noite|e ai)\b/.test(q)) {
    return { text: `Olá! ${HELP}`, blocks: [] };
  }
  if (/obrigad|valeu/.test(q)) {
    return { text: "Por nada! Se quiser, posso analisar seus padrões de gastos.", blocks: [] };
  }
  if (/ajuda|o que voce|como funciona|pode fazer/.test(q)) {
    return { text: HELP, blocks: [] };
  }

  return {
    text: `Ainda não sei responder isso com os dados desta demonstração, e prefiro não inventar. ${HELP}`,
    blocks: [],
  };
}
