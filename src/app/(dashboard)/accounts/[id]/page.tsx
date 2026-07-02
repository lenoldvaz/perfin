import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { TransactionListView } from "@/components/transaction-list-view";
import { formatCurrency } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { ChevronLeft, CheckCircle, XCircle } from "lucide-react";
import { notFound } from "next/navigation";
import { selectableCategories } from "@/lib/categories";
import { resolveIsTransfer } from "@/lib/transfers";

const TYPE_LABELS: Record<string, string> = {
  CHEQUING: "Chequing", SAVINGS: "Savings", CREDIT_CARD: "Credit Card",
  INVESTMENT: "Investment", BUSINESS_CHEQUING: "Biz Chequing", BUSINESS_CREDIT_CARD: "Biz Card",
};

export default async function AccountDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [account, categories, tags] = await Promise.all([
    prisma.account.findFirst({
      where: { id, userId: user!.id },
      include: { syncLogs: { orderBy: { syncedAt: "desc" }, take: 1 } },
    }),
    prisma.category.findMany({
      orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.tag.findMany({ where: { userId: user!.id }, orderBy: { name: "asc" } }),
  ]);

  if (!account) notFound();

  const transactions = await prisma.transaction.findMany({
    where: {
      accountId: id,
      status: { not: "IGNORED" },
    },
    include: {
      account: { select: { name: true, institution: true } },
      splits: { include: { category: true } },
      tags: { include: { tag: true } },
    },
    orderBy: { date: "desc" },
    take: 500,
  });

  let income = 0;
  let expense = 0;
  for (const t of transactions) {
    if (resolveIsTransfer(t.isTransferOverride, t.splits[0]?.category.plaidPrimary)) continue;
    const amount = Number(t.cadEquivalent ?? t.amount);
    if (amount < 0) income += -amount;
    else expense += amount;
  }

  const flatCategories = selectableCategories(categories);
  const lastSync = account.syncLogs[0];

  return (
    <div className="px-4 pt-12 pb-4 space-y-4">
      <Link href="/accounts" className="flex items-center gap-1 text-sm text-muted-foreground">
        <ChevronLeft size={16} /> Accounts
      </Link>

      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">{account.name}</h1>
          {lastSync && (
            lastSync.status === "success"
              ? <CheckCircle size={16} className="text-[#00c8a0] shrink-0" />
              : <XCircle size={16} className="text-destructive shrink-0" />
          )}
        </div>
        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
          <p className="text-sm text-muted-foreground">{account.institution}</p>
          <span className="text-muted-foreground text-xs">·</span>
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
            {TYPE_LABELS[account.type] ?? account.type}
          </Badge>
          {lastSync && (
            <span className="text-[10px] text-muted-foreground">
              synced {new Date(lastSync.syncedAt).toLocaleDateString("en-CA", { month: "short", day: "numeric" })}
            </span>
          )}
        </div>
      </div>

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

      <Card className="px-4 py-3 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {transactions.length} transaction{transactions.length === 1 ? "" : "s"}
        </p>
        {account.rewardsBalance != null && (
          <p className="text-sm font-semibold text-[#00c8a0]">
            {account.rewardsBalance.toLocaleString()} pts
          </p>
        )}
      </Card>

      <TransactionListView
        transactions={JSON.parse(JSON.stringify(transactions))}
        categories={JSON.parse(JSON.stringify(flatCategories))}
        allTags={JSON.parse(JSON.stringify(tags))}
        emptyMessage="No transactions on this account"
      />
    </div>
  );
}
