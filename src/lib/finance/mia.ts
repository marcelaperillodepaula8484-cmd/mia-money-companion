import {
  CATEGORY_LABELS,
  balanceOverview,
  filterTransactions,
  isIncome,
  largestExpense,
  movementSummary,
  recentTransactions,
  smallestExpense,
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

const MONTHS = [
  "janeiro",
  "fevereiro",
  "marco",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
const MONTH_LABELS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
const REFERENCE_YEAR = Number(REFERENCE_DATE.slice(0, 4));
const REFERENCE_MONTH = Number(REFERENCE_DATE.slice(5, 7));
const pad = (n: number) => String(n).padStart(2, "0");

function monthPeriod(month: number): Period {
  const start = `${REFERENCE_YEAR}-${pad(month)}-01`;
  const lastDay = new Date(Date.UTC(REFERENCE_YEAR, month, 0)).getUTCDate();
  const end = `${REFERENCE_YEAR}-${pad(month)}-${pad(lastDay)}`;
  const name = `${MONTH_LABELS[month - 1] ?? ""} de ${REFERENCE_YEAR}`;
  if (month === REFERENCE_MONTH) {
    return { start, end: REFERENCE_DATE, label: `em ${name} (até ${formatShortDate(REFERENCE_DATE)})` };
  }
  if (start < SAMPLE_START && end >= SAMPLE_START) {
    return { start, end, label: `em ${name} (a amostra começa em ${formatShortDate(SAMPLE_START)})` };
  }
  return { start, end, label: `em ${name}` };
}

/** dd/mm ou dd/mm/aaaa -> yyyy-mm-dd, ou null se a data não existir. */
function toIso(day: string, month: string, year: string | undefined): string | null {
  const y = year ? (year.length === 2 ? 2000 + Number(year) : Number(year)) : REFERENCE_YEAR;
  const d = Number(day);
  const m = Number(month);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null;
  }
  return `${y}-${pad(m)}-${pad(d)}`;
}

export function parsePeriod(q: string): Period {
  const dates = [...q.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g)]
    .map((m) => toIso(m[1] ?? "", m[2] ?? "", m[3]))
    .filter((d): d is string => d !== null);
  const [first, second] = dates;
  if (first && second) {
    const [start, end] = first <= second ? [first, second] : [second, first];
    return { start, end, label: `de ${formatDate(start)} a ${formatDate(end)}` };
  }
  if (first) return { start: first, end: first, label: `em ${formatDate(first)}` };

  const days = /ultim[oa]s?\s+(\d{1,3})\s+dias/.exec(q);
  if (days?.[1]) {
    const n = Math.max(1, Number(days[1]));
    const start = addDays(REFERENCE_DATE, -(n - 1));
    return {
      start,
      end: REFERENCE_DATE,
      label:
        start < SAMPLE_START
          ? `nos últimos ${n} dias (a amostra começa em ${formatDate(SAMPLE_START)})`
          : `nos últimos ${n} dias`,
    };
  }
  if (/\bontem\b/.test(q)) {
    const day = addDays(REFERENCE_DATE, -1);
    return { start: day, end: day, label: `ontem (${formatDate(day)})` };
  }
  if (/\bhoje\b/.test(q)) {
    return { start: REFERENCE_DATE, end: REFERENCE_DATE, label: `hoje (${formatDate(REFERENCE_DATE)})` };
  }
  if (/semana/.test(q)) {
    return { start: addDays(REFERENCE_DATE, -6), end: REFERENCE_DATE, label: "nos últimos 7 dias" };
  }
  if (/mes passado/.test(q)) return monthPeriod(REFERENCE_MONTH - 1);
  if (/(este|neste|nesse|esse|deste|desse|do) mes|mes atual/.test(q)) return monthPeriod(REFERENCE_MONTH);
  const month = MONTHS.findIndex((name) => new RegExp(`\\b${name}\\b`).test(q));
  if (month >= 0) return monthPeriod(month + 1);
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

const GENERIC_WORDS = new Set(["pagamento", "transferencia", "juros", "plaid", "conta"]);

/** Estabelecimentos citados na pergunta, pelo nome completo ou pela primeira palavra. */
function parseMerchant(q: string, txs: Transaction[]): Transaction[] {
  return txs.filter((t) => {
    if (t.category === "transferencia") return false;
    const name = normalize(t.name);
    const firstWord = name.split(/[^a-z0-9]+/)[0] ?? "";
    if (q.includes(name)) return true;
    return (
      firstWord.length >= 4 &&
      !GENERIC_WORDS.has(firstWord) &&
      new RegExp(`\\b${firstWord}\\b`).test(q)
    );
  });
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

  const explicitPeriod = period !== FULL_PERIOD;

  if (
    txs.length === 0 &&
    (explicitPeriod ||
      /gast|despes|transac|extrato|lancament|resum|moviment|categoria|padr|analis|maior|menor|receb|pendente/.test(
        q,
      ))
  ) {
    return {
      text: `Não encontrei transações ${scope}. A amostra desta demonstração vai de ${formatDate(SAMPLE_START)} a ${formatDate(REFERENCE_DATE)}.`,
      blocks: [],
    };
  }

  const summaryReply = (): MiaReply => {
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
    if (rows.some((r) => r.count > 0)) {
      blocks.push({ type: "categories", title: "Para onde foi o dinheiro", rows });
    }
    return {
      text: `${scope.charAt(0).toUpperCase()}${scope.slice(1)}, entraram **${formatUSD(summary.income)}** e saíram **${formatUSD(summary.spending)}** em gastos confirmados.${notes.length > 0 ? `\n\nObservação: ${notes.join("; ")}.` : ""}`,
      blocks,
    };
  };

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

  // Menor gasto
  if (/menor(es)? (gasto|despesa|compra)/.test(q)) {
    const low = smallestExpense(txs);
    if (!low) return { text: `Não encontrei gastos confirmados ${scope}.`, blocks: [] };
    const [item] = withAccountNames([low], accounts);
    return {
      text: `Seu menor gasto confirmado ${scope} foi **${low.name}**, de **${formatUSD(low.amount)}**, em ${formatDate(low.date)}.`,
      blocks: [
        {
          type: "highlight",
          label: "Menor gasto",
          value: formatUSD(low.amount),
          detail: `${low.name} · ${CATEGORY_LABELS[low.category]} · ${item?.accountName ?? ""} · ${formatDate(low.date)}`,
        },
      ],
    };
  }

  // Um estabelecimento específico (ex.: "quanto gastei no Uber?")
  const merchantTxs = parseMerchant(q, txs);
  const merchantName = merchantTxs[0]?.name;
  if (merchantName && merchantTxs.every((t) => t.name === merchantName)) {
    const totals = movementSummary(merchantTxs);
    const confirmed = merchantTxs.filter((t) => !t.pending).length;
    const parts: string[] = [];
    if (totals.income > 0) {
      parts.push(
        `Você recebeu **${formatUSD(totals.income)}** de ${merchantName} ${scope}, em ${plural(confirmed, "lançamento confirmado", "lançamentos confirmados")}.`,
      );
    } else if (totals.spending > 0) {
      parts.push(
        `Você gastou **${formatUSD(totals.spending)}** em ${merchantName} ${scope}, em ${plural(confirmed, "compra confirmada", "compras confirmadas")}.`,
      );
    } else {
      parts.push(`Não há gastos confirmados em ${merchantName} ${scope}.`);
    }
    if (totals.pendingCount > 0) {
      parts.push(
        `Há **${formatUSD(totals.pendingSpending)}** em ${plural(totals.pendingCount, "compra pendente", "compras pendentes")}, que mostro à parte.`,
      );
    }
    return {
      text: parts.join(" "),
      blocks: [
        {
          type: "transactions",
          title: `Transações · ${merchantName}`,
          items: withAccountNames(sortByDateDesc(merchantTxs), accounts),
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
    const list: Block = {
      type: "transactions",
      title: `Transações de ${label}`,
      items: withAccountNames(sortByDateDesc(own), accounts),
    };
    if (row.count === 0) {
      return {
        text: `Não há gastos confirmados com ${label} ${scope}.${pendingNote}`,
        blocks: [list],
      };
    }
    const blocks: Block[] = [
      {
        type: "highlight",
        label: `${CATEGORY_LABELS[category]} · confirmado`,
        value: formatUSD(row.total),
        detail: `${plural(row.count, "compra", "compras")} ${scope}`,
      },
      list,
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
    if (!top || top.count === 0) {
      return { text: `Não encontrei gastos confirmados ${scope}.`, blocks: [] };
    }
    return {
      text: `Aqui estão seus gastos confirmados por categoria ${scope}. **${CATEGORY_LABELS[top.category]}** lidera, com ${formatUSD(top.total)} (${formatPercent(top.share)} do total).`,
      blocks: [{ type: "categories", title: "Gastos por categoria", rows }],
    };
  }

  // Últimas transações
  if (/ultim|recent/.test(q) && !/ultim[oa]s?\s+\d+\s+dias/.test(q)) {
    const asked = /ultim[oa]s?\s+(\d{1,2})\s+(transac|lancament|moviment|compras|gastos)/.exec(q)?.[1];
    const recent = recentTransactions(txs, asked ? Math.min(Math.max(Number(asked), 1), 30) : 5);
    const pending = recent.filter((t) => t.pending).length;
    return {
      text: `${recent.length === 1 ? "Esta é sua transação mais recente" : `Estas são suas ${recent.length} transações mais recentes`}${account ? ` na conta ${account.name}` : ""}.${pending > 0 ? ` ${plural(pending, "delas ainda está pendente", "delas ainda estão pendentes")}.` : ""}`,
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
  if (/resum|moviment|gast|despes/.test(q)) return summaryReply();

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
  const asksBalance =
    /saldo|disponivel|divida|devendo|quanto (eu )?devo|limite|quanto (eu )?tenho|quanto dinheiro|meu dinheiro|fatura/.test(
      q,
    );
  if (asksBalance || (account && /conta|cartao|poupanca/.test(q))) {
    const shown = account ? [account] : accounts;
    const overview = balanceOverview(shown);
    const cards = shown.filter((a) => a.type === "credit");
    if (/limite|credito disponivel/.test(q) && cards.length > 0) {
      const reported = cards.filter((a) => a.balances.available !== null);
      const sentences: string[] = [];
      if (reported.length > 0) {
        sentences.push(
          `O crédito disponível informado é de **${formatUSD(overview.creditAvailable)}** (${reported.map((a) => a.name).join(", ")}).`,
        );
      }
      if (overview.creditUnreported.length > 0) {
        sentences.push(
          `${overview.creditUnreported.join(", ")} não informa o crédito disponível, então não entra nessa soma.`,
        );
      }
      sentences.push("Limite de crédito não é saldo: é um valor que pode ser usado e vira dívida.");
      return { text: sentences.join(" "), blocks: [{ type: "balances", overview, accounts: shown }] };
    }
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

  if (explicitPeriod) return summaryReply();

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
