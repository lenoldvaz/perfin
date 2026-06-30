import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { AccountsView } from "@/components/accounts-view";

export default async function AccountsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const accounts = await prisma.account.findMany({
    where: { userId: user!.id, isActive: true },
    include: {
      syncLogs: {
        orderBy: { syncedAt: "desc" },
        take: 1,
      },
    },
    orderBy: [{ institution: "asc" }, { name: "asc" }],
  });

  return (
    <div className="px-4 pt-12 pb-4 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Accounts</h1>
        <p className="text-muted-foreground text-sm mt-1">{accounts.length} connected</p>
      </div>
      <AccountsView accounts={JSON.parse(JSON.stringify(accounts))} />
    </div>
  );
}
