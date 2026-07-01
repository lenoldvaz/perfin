import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { IgnoredTransactionsView } from "@/components/ignored-transactions-view";

export default async function IgnoredTransactionsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const transactions = await prisma.transaction.findMany({
    where: {
      account: { userId: user!.id },
      status: "IGNORED",
    },
    include: {
      account: { select: { name: true, institution: true } },
      splits: { include: { category: true } },
      tags: { include: { tag: true } },
    },
    orderBy: { date: "desc" },
  });

  return (
    <div className="px-4 pt-12 pb-4 space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Ignored Transactions</h1>
      <IgnoredTransactionsView transactions={JSON.parse(JSON.stringify(transactions))} />
    </div>
  );
}
