"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import Link from "next/link";
import { MonthlyTrendChart } from "@/components/monthly-trend-chart";

interface CategoryTotal {
  categoryId: string;
  name: string;
  color: string;
  total: number;
}

interface MonthlyTotal {
  month: string;
  total: number;
}

interface Props {
  currentMonth: string;
  categoryTotals: CategoryTotal[];
  totalSpend: number;
  transactionCount: number;
  monthlyTrend?: MonthlyTotal[];
}

export function InsightsView({ currentMonth, categoryTotals, totalSpend, transactionCount, monthlyTrend }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [year, month] = currentMonth.split("-").map(Number);
  const monthLabel = new Date(year, month - 1, 1).toLocaleDateString("en-CA", {
    month: "long",
    year: "numeric",
  });

  function navigate(newMonth: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("month", newMonth);
    router.push(`${pathname}?${params.toString()}`);
  }

  function prevMonth() {
    const d = new Date(year, month - 2, 1);
    navigate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }

  function nextMonth() {
    const d = new Date(year, month, 1);
    navigate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }

  const topCategory = categoryTotals[0];

  return (
    <div className="space-y-4">
      {/* Month picker */}
      <div className="flex items-center justify-between">
        <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
          <ChevronLeft size={20} />
        </button>
        <span className="font-semibold text-sm">{monthLabel}</span>
        <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-2">
        <Card className="px-3 py-2.5 text-center">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Total spend</p>
          <p className="text-sm font-semibold mt-0.5 truncate">{formatCurrency(totalSpend, "CAD")}</p>
        </Card>
        <Card className="px-3 py-2.5 text-center">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Top category</p>
          <p className="text-sm font-semibold mt-0.5 truncate">{topCategory?.name ?? "—"}</p>
        </Card>
      </div>

      {monthlyTrend && monthlyTrend.length > 0 && <MonthlyTrendChart data={monthlyTrend} />}

      {categoryTotals.length === 0 ? (
        <Card className="px-4 py-10 text-center">
          <p className="text-muted-foreground text-sm">No categorized spending this month</p>
        </Card>
      ) : (
        <>
          {/* Pie chart */}
          <Card className="px-2 py-4">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryTotals}
                    dataKey="total"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                  >
                    {categoryTotals.map((c) => (
                      <Cell key={c.categoryId} fill={c.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(Number(value), "CAD")} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Breakdown table */}
          <div className="space-y-2">
            {categoryTotals.map((c) => {
              const pct = totalSpend > 0 ? (c.total / totalSpend) * 100 : 0;
              return (
                <Link key={c.categoryId} href={`/categories/${c.categoryId}`}>
                  <Card className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-muted/40 transition-colors">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: c.color }}
                      />
                      <p className="font-medium text-sm truncate">{c.name}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-semibold text-sm">{formatCurrency(c.total, "CAD")}</p>
                      <p className="text-xs text-muted-foreground">{pct.toFixed(1)}%</p>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </>
      )}

      <p className="text-xs text-muted-foreground text-center pt-2">
        {transactionCount} transaction{transactionCount === 1 ? "" : "s"} this month
      </p>
    </div>
  );
}
