import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { HomeView } from "@/components/home-view";
import { resolveIsTransfer } from "@/lib/transfers";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [transactions, accounts] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        account: { userId: user!.id },
        date: { gte: startOfMonth },
        status: "POSTED",
      },
      include: { splits: { include: { category: true } }, tags: { include: { tag: true } } },
      orderBy: { date: "desc" },
      take: 10,
    }),
    prisma.account.findMany({
      where: { userId: user!.id, isActive: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  let totalSpend = 0;
  for (const t of transactions) {
    if (resolveIsTransfer(t.isTransferOverride, t.splits[0]?.category.plaidPrimary)) continue;
    totalSpend += Number(t.cadEquivalent ?? t.amount);
  }

  return (
    <HomeView
      user={{ name: user!.user_metadata?.name ?? user!.email ?? "You" }}
      totalSpend={totalSpend}
      recentTransactions={JSON.parse(JSON.stringify(transactions))}
      accounts={JSON.parse(JSON.stringify(accounts))}
    />
  );
}
