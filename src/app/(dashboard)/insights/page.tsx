import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { InsightsView } from "@/components/insights-view";
import { resolveIsTransfer } from "@/lib/transfers";

interface SearchParams {
  month?: string;
}

export default async function InsightsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const params = await searchParams;

  const now = new Date();
  const monthStr = params.month ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [year, month] = monthStr.split("-").map(Number);
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 1);

  const transactions = await prisma.transaction.findMany({
    where: {
      account: { userId: user!.id },
      date: { gte: startDate, lt: endDate },
      status: "POSTED",
    },
    include: { splits: { include: { category: true } } },
  });

  const totalsByCategory = new Map<string, { name: string; color: string; total: number }>();
  let totalSpend = 0;

  for (const t of transactions) {
    if (resolveIsTransfer(t.isTransferOverride, t.splits[0]?.category.plaidPrimary)) continue;
    const amount = Number(t.cadEquivalent ?? t.amount);
    if (amount <= 0) continue; // Plaid sign convention: positive = expense, negative = income
    const expense = amount;
    totalSpend += expense;

    if (t.splits.length === 0) continue;
    for (const split of t.splits) {
      const key = split.category.id;
      const existing = totalsByCategory.get(key);
      const splitAmount = Math.abs(Number(split.amount));
      if (existing) {
        existing.total += splitAmount;
      } else {
        totalsByCategory.set(key, {
          name: split.category.name,
          color: split.category.color,
          total: splitAmount,
        });
      }
    }
  }

  const categoryTotals = Array.from(totalsByCategory.entries())
    .map(([categoryId, v]) => ({ categoryId, ...v }))
    .sort((a, b) => b.total - a.total);

  return (
    <div className="px-4 pt-12 pb-4 space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Insights</h1>
      <InsightsView
        currentMonth={monthStr}
        categoryTotals={categoryTotals}
        totalSpend={totalSpend}
        transactionCount={transactions.length}
      />
    </div>
  );
}
