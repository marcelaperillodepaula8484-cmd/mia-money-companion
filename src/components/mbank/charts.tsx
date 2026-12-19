import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { CATEGORY_LABELS, type CategorySummary } from "@/lib/finance/analytics";
import { formatUSD } from "@/lib/finance/format";

import { CATEGORY_META } from "./category-meta";

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--card)",
  color: "var(--foreground)",
  fontSize: 12,
  boxShadow: "var(--shadow-soft)",
};

export function CategoryCharts({ rows }: { rows: CategorySummary[] }) {
  const data = rows
    .filter((r) => r.total > 0)
    .map((r) => ({
      name: CATEGORY_LABELS[r.category],
      total: r.total,
      color: CATEGORY_META[r.category].color,
    }));
  const total = data.reduce((sum, d) => sum + d.total, 0);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="relative h-52" role="img" aria-label="Gráfico de rosca dos gastos por categoria">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="total"
              nameKey="name"
              innerRadius="62%"
              outerRadius="92%"
              paddingAngle={2}
              stroke="none"
            >
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip formatter={(value) => formatUSD(Number(value))} contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] text-muted-foreground">Total confirmado</span>
          <span className="font-display text-lg font-semibold tabular-nums">{formatUSD(total)}</span>
        </div>
      </div>
      <div className="h-52" role="img" aria-label="Gráfico de barras dos gastos por categoria">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 0 }}>
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="name"
              width={92}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            />
            <Tooltip
              cursor={{ fill: "var(--muted)" }}
              formatter={(value) => formatUSD(Number(value))}
              contentStyle={tooltipStyle}
            />
            <Bar dataKey="total" name="Gasto" radius={[0, 8, 8, 0]} barSize={16}>
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
