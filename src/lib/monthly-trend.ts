import { resolveIsTransfer } from "@/lib/transfers";

interface TransactionLike {
  date: Date | string;
  amount: unknown;
  cadEquivalent: unknown;
  isTransferOverride?: boolean | null;
  splits: { category: { plaidPrimary?: string | null } }[];
}

/**
 * Total expense (CAD) per calendar month for the trailing N months up to
 * and including `anchor`'s month (defaults to now), excluding transfers.
 * Months with no spend are included as zero so the chart shows a
 * continuous axis.
 */
export function monthlySpendTrend(
  transactions: TransactionLike[],
  months = 12,
  anchor: Date = new Date()
): { month: string; total: number }[] {
  const spendByMonth = new Map<string, number>();

  for (const t of transactions) {
    if (resolveIsTransfer(t.isTransferOverride, t.splits[0]?.category.plaidPrimary)) continue;
    const amount = Number(t.cadEquivalent ?? t.amount);
    if (amount <= 0) continue; // Plaid sign convention: positive = expense
    const date = new Date(t.date);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    spendByMonth.set(key, (spendByMonth.get(key) ?? 0) + amount);
  }

  const trend: { month: string; total: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(anchor.getFullYear(), anchor.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    trend.push({ month: key, total: spendByMonth.get(key) ?? 0 });
  }
  return trend;
}
