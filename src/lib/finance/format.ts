const usd = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "USD" });

/** US$ 1.234,56 */
export const formatUSD = (value: number) => usd.format(value).replace(/\u00a0/g, " ");

/** yyyy-mm-dd -> dd/mm/yyyy */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d ?? ""}/${m ?? ""}/${y ?? ""}`;
}

/** yyyy-mm-dd -> dd/mm */
export function formatShortDate(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${d ?? ""}/${m ?? ""}`;
}

export const formatPercent = (share: number) => `${Math.round(share * 100)}%`;

export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
