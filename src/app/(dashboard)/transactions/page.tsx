import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { TransactionGridView } from "@/components/transaction-grid";
import Link from "next/link";
import { Upload } from "lucide-react";
import { resolveIsTransfer } from "@/lib/transfers";

const MAX_ROWS = 1000;
const BUSINESS_ACCOUNT_TYPES = ["BUSINESS_CHEQUING", "BUSINESS_CREDIT_CARD"];

interface SearchParams {
  from?: string;
  to?: string;
  account?: string;
  currency?: string;
  search?: string;
}

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const params = await searchParams;

  const now = new Date();
  const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1);
  const defaultTo = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const fromDate = params.from ? new Date(params.from) : defaultFrom;
  const toDate = params.to ? new Date(params.to) : defaultTo;
  const toDateExclusive = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate() + 1);

  const [transactions, accounts, categories, tags] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        account: {
          userId: user!.id,
          ...(params.account ? { id: params.account } : {}),
        },
        date: { gte: fromDate, lt: toDateExclusive },
        status: { not: "IGNORED" },
        ...(params.currency && params.currency !== "ALL" ? { currency: params.currency } : {}),
        ...(params.search
          ? {
              OR: [
                { description: { contains: params.search, mode: "insensitive" } },
                { merchantName: { contains: params.search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        account: { select: { name: true, institution: true, type: true, currency: true } },
        splits: { include: { category: true } },
        tags: { include: { tag: true } },
      },
      orderBy: { date: "desc" },
      take: MAX_ROWS,
    }),
    prisma.account.findMany({
      where: { userId: user!.id, isActive: true },
      select: { id: true, name: true, institution: true, currency: true },
      orderBy: { name: "asc" },
    }),
    prisma.category.findMany({
      orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.tag.findMany({
      where: { userId: user!.id },
      orderBy: { name: "asc" },
    }),
  ]);

  const byCurrency = new Map<string, { income: number; expense: number }>();
  let incomeCad = 0;
  let expenseCad = 0;

  // Plaid sign convention: positive = expense, negative = income.
  // Transfers (credit card/loan payments, investment transfers) are excluded
  // from totals — the underlying spend is already itemized elsewhere.
  for (const t of transactions) {
    if (resolveIsTransfer(t.isTransferOverride, t.splits[0]?.category.plaidPrimary)) continue;
    const native = Number(t.amount);
    const cad = Number(t.cadEquivalent ?? t.amount);
    const bucket = byCurrency.get(t.currency) ?? { income: 0, expense: 0 };
    if (native < 0) bucket.income += -native;
    else bucket.expense += native;
    byCurrency.set(t.currency, bucket);
    if (cad < 0) incomeCad += -cad;
    else expenseCad += cad;
  }

  const transactionsWithBusinessFlag = transactions.map((t) => ({
    ...t,
    isBusiness: t.isBusinessOverride ?? BUSINESS_ACCOUNT_TYPES.includes(t.account.type),
    isTransfer: resolveIsTransfer(t.isTransferOverride, t.splits[0]?.category.plaidPrimary),
  }));

  return (
    <div className="px-4 pt-12 pb-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
        <Link
          href="/transactions/import"
          className="flex items-center gap-1.5 text-sm text-[#00c8a0] font-medium"
        >
          <Upload size={16} />
          Import
        </Link>
      </div>
      {transactions.length === MAX_ROWS && (
        <p className="text-xs text-amber-600">
          Showing the first {MAX_ROWS} transactions — narrow your date range to see more.
        </p>
      )}
      <TransactionGridView
        transactions={JSON.parse(JSON.stringify(transactionsWithBusinessFlag))}
        accounts={JSON.parse(JSON.stringify(accounts))}
        categories={JSON.parse(JSON.stringify(categories))}
        allTags={JSON.parse(JSON.stringify(tags))}
        from={fromDate.toISOString()}
        to={toDate.toISOString()}
        currencyFilter={params.currency ?? "ALL"}
        currencyTotals={{
          incomeCad,
          expenseCad,
          byCurrency: Object.fromEntries(byCurrency),
        }}
      />
    </div>
  );
}
