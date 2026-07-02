import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { TransactionListView } from "@/components/transaction-list-view";
import { formatCurrency } from "@/lib/format";
import { Card } from "@/components/ui/card";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { selectableCategories } from "@/lib/categories";
import { resolveIsTransfer } from "@/lib/transfers";

export default async function MerchantDetailPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string }>;
}) {
  const { name } = await searchParams;
  if (!name) notFound();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [categories, tags] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.tag.findMany({ where: { userId: user!.id }, orderBy: { name: "asc" } }),
  ]);

  const transactions = await prisma.transaction.findMany({
    where: {
      account: { userId: user!.id },
      status: { not: "IGNORED" },
      merchantName: name,
    },
    include: {
      account: { select: { name: true, institution: true } },
      splits: { include: { category: true } },
      tags: { include: { tag: true } },
    },
    orderBy: { date: "desc" },
    take: 500,
  });

  if (transactions.length === 0) notFound();

  let income = 0;
  let expense = 0;
  for (const t of transactions) {
    if (resolveIsTransfer(t.isTransferOverride, t.splits[0]?.category.plaidPrimary)) continue;
    const amount = Number(t.cadEquivalent ?? t.amount);
    if (amount < 0) income += -amount;
    else expense += amount;
  }

  const flatCategories = selectableCategories(categories);

  return (
    <div className="px-4 pt-12 pb-4 space-y-4">
      <Link href="/transactions" className="flex items-center gap-1 text-sm text-muted-foreground">
        <ChevronLeft size={16} /> Transactions
      </Link>

      <h1 className="text-2xl font-bold tracking-tight">{name}</h1>

      <div className="grid grid-cols-2 gap-2">
        <Card className="px-3 py-2.5 text-center">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest">In</p>
          <p className="text-sm font-semibold mt-0.5 truncate">{formatCurrency(income, "CAD")}</p>
        </Card>
        <Card className="px-3 py-2.5 text-center">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Out</p>
          <p className="text-sm font-semibold mt-0.5 truncate">{formatCurrency(expense, "CAD")}</p>
        </Card>
      </div>

      <Card className="px-4 py-3">
        <p className="text-sm text-muted-foreground">
          {transactions.length} transaction{transactions.length === 1 ? "" : "s"}
        </p>
      </Card>

      <TransactionListView
        transactions={JSON.parse(JSON.stringify(transactions))}
        categories={JSON.parse(JSON.stringify(flatCategories))}
        allTags={JSON.parse(JSON.stringify(tags))}
        emptyMessage="No transactions from this merchant"
      />
    </div>
  );
}
