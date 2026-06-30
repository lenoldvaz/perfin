import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Plus } from "lucide-react";

const SOURCE_LABELS: Record<string, string> = {
  PLAID: "Plaid", SALTEDGE: "Salt Edge", WISE: "Wise", MANUAL: "Manual",
};

const TYPE_LABELS: Record<string, string> = {
  CHEQUING: "Chequing", SAVINGS: "Savings", CREDIT_CARD: "Credit Card",
  INVESTMENT: "Investment", BUSINESS_CHEQUING: "Business Chequing", BUSINESS_CREDIT_CARD: "Business Card",
};

export default async function AccountsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const accounts = await prisma.account.findMany({
    where: { userId: user!.id, isActive: true },
    orderBy: [{ institution: "asc" }, { name: "asc" }],
  });

  return (
    <div className="px-4 pt-12 pb-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Accounts</h1>
          <p className="text-muted-foreground text-sm mt-1">{accounts.length} connected</p>
        </div>
        <Link href="/transactions/import" className="flex items-center gap-1.5 text-sm text-[#00c8a0] font-medium">
          <Plus size={16} /> Add
        </Link>
      </div>

      {accounts.length === 0 ? (
        <Card className="px-4 py-10 text-center">
          <p className="text-muted-foreground text-sm">No accounts yet</p>
          <p className="text-xs text-muted-foreground mt-1">Import a CSV to add your first account.</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {accounts.map((account) => (
            <Card key={account.id} className="px-4 py-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm">{account.name}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <p className="text-xs text-muted-foreground">{account.institution}</p>
                    <span className="text-muted-foreground text-xs">·</span>
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{TYPE_LABELS[account.type] ?? account.type}</Badge>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">{SOURCE_LABELS[account.source] ?? account.source}</Badge>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-medium text-muted-foreground">{account.currency}</p>
                  {account.rewardsBalance != null && (
                    <p className="text-sm font-semibold text-[#00c8a0]">{account.rewardsBalance.toLocaleString()} pts</p>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
