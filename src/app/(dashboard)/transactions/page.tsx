import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { TransactionsView } from "@/components/transactions-view";
import Link from "next/link";
import { Upload } from "lucide-react";

interface SearchParams {
  month?: string;
  account?: string;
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
  const monthStr = params.month ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [year, month] = monthStr.split("-").map(Number);
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 1);

  const [transactions, accounts] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        account: {
          userId: user!.id,
          ...(params.account ? { id: params.account } : {}),
        },
        date: { gte: startDate, lt: endDate },
        status: { not: "IGNORED" },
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
        account: { select: { name: true, institution: true } },
        splits: { include: { category: true } },
        tags: { include: { tag: true } },
      },
      orderBy: { date: "desc" },
    }),
    prisma.account.findMany({
      where: { userId: user!.id, isActive: true },
      select: { id: true, name: true, institution: true },
      orderBy: { name: "asc" },
    }),
  ]);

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
      <TransactionsView
        transactions={JSON.parse(JSON.stringify(transactions))}
        accounts={JSON.parse(JSON.stringify(accounts))}
        currentMonth={monthStr}
      />
    </div>
  );
}
