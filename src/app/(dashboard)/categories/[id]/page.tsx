import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { TransactionListView } from "@/components/transaction-list-view";
import { formatCurrency } from "@/lib/format";
import { Card } from "@/components/ui/card";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { selectableCategories } from "@/lib/categories";
import { monthlySpendTrend } from "@/lib/monthly-trend";
import { MonthlyTrendChart } from "@/components/monthly-trend-chart";

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [category, categories, tags] = await Promise.all([
    prisma.category.findUnique({ where: { id } }),
    prisma.category.findMany({
      orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.tag.findMany({ where: { userId: user!.id }, orderBy: { name: "asc" } }),
  ]);

  if (!category) notFound();

  const childIds = categories.filter((c) => c.parentId === id).map((c) => c.id);
  const categoryIds = [id, ...childIds];

  const transactions = await prisma.transaction.findMany({
    where: {
      account: { userId: user!.id },
      status: { not: "IGNORED" },
      splits: { some: { categoryId: { in: categoryIds } } },
    },
    include: {
      account: { select: { name: true, institution: true } },
      splits: { include: { category: true } },
      tags: { include: { tag: true } },
    },
    orderBy: { date: "desc" },
    take: 500,
  });

  let total = 0;
  for (const t of transactions) {
    total += Number(t.cadEquivalent ?? t.amount);
  }

  const now = new Date();
  const trendStart = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  const trendTransactions = await prisma.transaction.findMany({
    where: {
      account: { userId: user!.id },
      status: "POSTED",
      date: { gte: trendStart },
      splits: { some: { categoryId: { in: categoryIds } } },
    },
    select: {
      date: true,
      amount: true,
      cadEquivalent: true,
      isTransferOverride: true,
      splits: { select: { category: { select: { plaidPrimary: true } } } },
    },
  });
  const monthlyTrend = monthlySpendTrend(trendTransactions);

  const flatCategories = selectableCategories(categories);

  return (
    <div className="px-4 pt-12 pb-4 space-y-4">
      <Link href="/categories" className="flex items-center gap-1 text-sm text-muted-foreground">
        <ChevronLeft size={16} /> Categories
      </Link>

      <div className="flex items-center gap-2">
        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: category.color }} />
        <h1 className="text-2xl font-bold tracking-tight">{category.name}</h1>
      </div>

      <Card className="px-4 py-3 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {transactions.length} transaction{transactions.length === 1 ? "" : "s"}
        </p>
        <p className="text-lg font-bold">{formatCurrency(total, "CAD")}</p>
      </Card>

      <MonthlyTrendChart data={monthlyTrend} />

      <TransactionListView
        transactions={JSON.parse(JSON.stringify(transactions))}
        categories={JSON.parse(JSON.stringify(flatCategories))}
        allTags={JSON.parse(JSON.stringify(tags))}
        emptyMessage="No transactions in this category"
      />
    </div>
  );
}
