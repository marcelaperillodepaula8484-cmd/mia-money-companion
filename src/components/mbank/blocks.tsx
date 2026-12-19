import {
  BriefcaseBusiness,
  CreditCard,
  Landmark,
  PiggyBank,
  Repeat,
  Trophy,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { CATEGORY_LABELS } from "@/lib/finance/analytics";
import type { Block, TransactionItem } from "@/lib/finance/chat-types";
import { formatDate, formatPercent, formatUSD } from "@/lib/finance/format";
import type { Account } from "@/lib/finance/types";
import { cn } from "@/lib/utils";

import { CATEGORY_META } from "./category-meta";
import { CategoryCharts } from "./charts";

function Panel({ title, tag, children }: { title?: string; tag?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
      {title && (
        <header className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h3 className="min-w-0 font-display text-[15px] font-semibold">{title}</h3>
          {tag && (
            <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
              {tag}
            </span>
          )}
        </header>
      )}
      {children}
    </section>
  );
}

function accountIcon(account: Account): LucideIcon {
  if (account.id === "acc-business") return BriefcaseBusiness;
  if (account.subtype === "savings") return PiggyBank;
  if (account.type === "credit") return CreditCard;
  return Landmark;
}

const SUBTYPE_LABEL: Record<Account["subtype"], string> = {
  checking: "Conta corrente",
  savings: "Poupança",
  "credit card": "Cartão de crédito",
};

function AccountHeader({ account }: { account: Account }) {
  const Icon = accountIcon(account);
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{account.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {SUBTYPE_LABEL[account.subtype]} · •••• {account.mask}
        </p>
      </div>
    </div>
  );
}

function AccountsBlock({ accounts }: { accounts: Account[] }) {
  return (
    <Panel title="Suas contas" tag="Plaid Sandbox · exemplo">
      <ul className="grid gap-3 sm:grid-cols-2">
        {accounts.map((a) => (
          <li key={a.id} className="rounded-xl border bg-background/60 p-3">
            <AccountHeader account={a} />
            <dl className="mt-3 flex gap-2 text-xs">
              <div className="rounded-lg bg-card px-2.5 py-1.5">
                <dt className="text-muted-foreground">Tipo</dt>
                <dd className="font-medium">{a.type === "credit" ? "Crédito" : "Depósito"}</dd>
              </div>
              <div className="rounded-lg bg-card px-2.5 py-1.5">
                <dt className="text-muted-foreground">Moeda</dt>
                <dd className="font-medium">{a.currency}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Tile({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "strong" | "muted";
}) {
  return (
    <div
      className={cn(
        "rounded-xl p-3.5",
        tone === "strong" && "bg-brand-gradient text-primary-foreground",
        tone === "default" && "border bg-background/60",
        tone === "muted" && "border border-dashed bg-transparent",
      )}
    >
      <p className={cn("text-xs", tone === "strong" ? "opacity-80" : "text-muted-foreground")}>
        {label}
      </p>
      <p className="mt-1 font-display text-xl font-semibold tabular-nums">{value}</p>
      {hint && (
        <p className={cn("mt-1 text-[11px]", tone === "strong" ? "opacity-80" : "text-muted-foreground")}>
          {hint}
        </p>
      )}
    </div>
  );
}

function BalancesBlock({ block }: { block: Extract<Block, { type: "balances" }> }) {
  const { overview, accounts } = block;
  const hasDeposit = accounts.some((a) => a.type === "depository");
  const hasCredit = accounts.some((a) => a.type === "credit");
  return (
    <Panel title="Saldos" tag="Valores em USD">
      <div className="grid gap-3 sm:grid-cols-3">
        {hasDeposit && (
          <Tile
            tone="strong"
            label="Dinheiro disponível"
            value={formatUSD(overview.cashAvailable)}
            hint={`Saldo atual: ${formatUSD(overview.cashCurrent)}`}
          />
        )}
        {hasCredit && (
          <Tile label="Dívidas nos cartões" value={formatUSD(overview.debt)} hint="Valor que você deve" />
        )}
        {hasCredit && (
          <Tile
            tone="muted"
            label="Limite de crédito disponível"
            value={formatUSD(overview.creditAvailable)}
            hint={
              overview.creditUnreported.length > 0
                ? `Não é saldo. ${overview.creditUnreported.join(", ")} não informa o disponível.`
                : "Não é saldo: é crédito que pode ser usado."
            }
          />
        )}
      </div>
      <ul className="mt-4 divide-y">
        {accounts.map((a) => {
          const credit = a.type === "credit";
          return (
            <li
              key={a.id}
              className="flex flex-col gap-2 py-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-3"
            >
              <AccountHeader account={a} />
              <dl className="flex justify-between gap-4 pl-13 text-xs sm:justify-end sm:gap-6 sm:pl-0 sm:text-right">
                <div>
                  <dt className="text-muted-foreground">{credit ? "Dívida" : "Saldo atual"}</dt>
                  <dd className="text-sm font-semibold tabular-nums">{formatUSD(a.balances.current)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{credit ? "Crédito disp." : "Disponível"}</dt>
                  <dd className="text-sm font-semibold tabular-nums">
                    {a.balances.available === null ? (
                      <span className="font-normal text-muted-foreground">Não informado</span>
                    ) : (
                      formatUSD(a.balances.available)
                    )}
                  </dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function TransactionRow({ item }: { item: TransactionItem }) {
  const { icon: Icon } = CATEGORY_META[item.category];
  const inflow = item.amount < 0;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-foreground/70">
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium sm:truncate">{item.name}</p>
          <p className="text-xs text-muted-foreground sm:truncate">
            {formatDate(item.date)} · {CATEGORY_LABELS[item.category]} · {item.accountName}
          </p>
        </div>
      </div>
      <p
        className={cn(
          "text-sm font-semibold tabular-nums",
          inflow && "text-primary-glow",
          item.pending && "text-muted-foreground",
        )}
      >
        {inflow ? "+ " : "− "}
        {formatUSD(Math.abs(item.amount))}
      </p>
    </li>
  );
}

function TransactionsBlock({ block }: { block: Extract<Block, { type: "transactions" }> }) {
  const pending = block.items.filter((t) => t.pending);
  const confirmed = block.items.filter((t) => !t.pending);
  const groups = [
    { label: "Pendentes", items: pending },
    { label: "Confirmadas", items: confirmed },
  ].filter((g) => g.items.length > 0);
  return (
    <Panel title={block.title} tag="Transações simuladas">
      <div className="max-h-[26rem] space-y-3 overflow-y-auto pr-1">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="flex items-center gap-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  group.label === "Pendentes" ? "bg-muted-foreground/50" : "bg-primary-glow",
                )}
              />
              {group.label} · {group.items.length}
            </p>
            <ul className="divide-y">
              {group.items.map((item) => (
                <TransactionRow key={item.id} item={item} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function CategoriesBlock({ block }: { block: Extract<Block, { type: "categories" }> }) {
  return (
    <Panel title={block.title} tag="Somente confirmados">
      <CategoryCharts rows={block.rows} />
      <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {block.rows.map((row) => (
          <li key={row.category} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: CATEGORY_META[row.category].color }}
              />
              <span className="truncate">{CATEGORY_LABELS[row.category]}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{formatPercent(row.share)}</span>
            </span>
            <span className="text-right">
              <span className="font-semibold tabular-nums">{formatUSD(row.total)}</span>
              {row.pendingCount > 0 && (
                <span className="block text-[11px] text-muted-foreground">
                  + {formatUSD(row.pendingTotal)} pendente
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function SummaryBlock({ block }: { block: Extract<Block, { type: "summary" }> }) {
  const s = block.summary;
  return (
    <Panel title={block.title} tag={`${s.transactionCount} lançamentos`}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Tile label="Entradas" value={formatUSD(s.income)} hint="Recebimentos confirmados" />
        <Tile label="Saídas" value={formatUSD(s.spending)} hint="Gastos confirmados" />
        <Tile
          tone="strong"
          label="Resultado do período"
          value={`${s.net < 0 ? "− " : ""}${formatUSD(Math.abs(s.net))}`}
          hint="Entradas menos saídas"
        />
      </div>
      <dl className="mt-3 grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
        <div className="flex justify-between gap-3 rounded-lg bg-muted px-3 py-2">
          <dt>Gastos pendentes (à parte)</dt>
          <dd className="font-medium text-foreground tabular-nums">{formatUSD(s.pendingSpending)}</dd>
        </div>
        <div className="flex justify-between gap-3 rounded-lg bg-muted px-3 py-2">
          <dt>Transferências internas ignoradas</dt>
          <dd className="font-medium text-foreground tabular-nums">{s.internalTransfers}</dd>
        </div>
      </dl>
    </Panel>
  );
}

function HighlightBlock({ block }: { block: Extract<Block, { type: "highlight" }> }) {
  return (
    <section className="rounded-2xl bg-brand-gradient p-5 text-primary-foreground shadow-soft">
      <p className="text-xs opacity-80">{block.label}</p>
      <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{block.value}</p>
      <p className="mt-2 text-sm opacity-90">{block.detail}</p>
    </section>
  );
}

function InsightsBlock({ block }: { block: Extract<Block, { type: "insights" }> }) {
  const { topCategory, mostFrequent, averagePurchase, purchaseCount } = block.insights;
  const cards: { icon: LucideIcon; kicker: string; title: string; value: string; detail: string }[] = [];
  if (topCategory) {
    cards.push({
      icon: Trophy,
      kicker: "Maior despesa",
      title: CATEGORY_LABELS[topCategory.category],
      value: formatUSD(topCategory.total),
      detail: `${formatPercent(topCategory.share)} de tudo o que você gastou`,
    });
  }
  if (mostFrequent) {
    cards.push({
      icon: Repeat,
      kicker: "Mais frequente",
      title: CATEGORY_LABELS[mostFrequent.category],
      value: `${mostFrequent.count} compras`,
      detail: `Somando ${formatUSD(mostFrequent.total)}`,
    });
  }
  cards.push({
    icon: Wallet,
    kicker: "Valor médio",
    title: "Por compra",
    value: formatUSD(averagePurchase),
    detail: `Média de ${purchaseCount} compras confirmadas`,
  });
  return (
    <Panel title="Seus padrões de gastos" tag="Análise da Mia">
      <ol className="grid gap-3 sm:grid-cols-3">
        {cards.map((card, i) => (
          <li key={card.kicker} className="rounded-xl border bg-background/60 p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex size-9 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <card.icon className="size-4" />
              </span>
              <span className="font-display text-2xl font-semibold text-primary/15">{i + 1}</span>
            </div>
            <p className="mt-3 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              {card.kicker}
            </p>
            <p className="text-sm font-medium">{card.title}</p>
            <p className="mt-1 font-display text-xl font-semibold tabular-nums">{card.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{card.detail}</p>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

export function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "accounts":
      return <AccountsBlock accounts={block.accounts} />;
    case "balances":
      return <BalancesBlock block={block} />;
    case "transactions":
      return <TransactionsBlock block={block} />;
    case "categories":
      return <CategoriesBlock block={block} />;
    case "summary":
      return <SummaryBlock block={block} />;
    case "highlight":
      return <HighlightBlock block={block} />;
    case "insights":
      return <InsightsBlock block={block} />;
  }
}
