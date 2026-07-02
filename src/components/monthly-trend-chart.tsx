"use client";

import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";

interface MonthlyTotal {
  month: string; // "YYYY-MM"
  total: number;
}

interface Props {
  data: MonthlyTotal[];
  title?: string;
}

function monthLabel(key: string) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-CA", { month: "short" });
}

export function MonthlyTrendChart({ data, title = "Last 12 months" }: Props) {
  const hasData = data.some((d) => d.total > 0);

  return (
    <Card className="px-2 py-4">
      <p className="text-xs text-muted-foreground uppercase tracking-widest px-2 mb-2">{title}</p>
      {!hasData ? (
        <p className="text-sm text-muted-foreground text-center py-8">No spending in this period</p>
      ) : (
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.map((d) => ({ ...d, label: monthLabel(d.month) }))}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip
                formatter={(value) => formatCurrency(Number(value), "CAD")}
                labelClassName="text-xs"
                contentStyle={{ fontSize: 12, borderRadius: 8 }}
              />
              <Bar dataKey="total" fill="#00c8a0" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
