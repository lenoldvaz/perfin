"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PlaidLinkButton } from "@/components/plaid-link-button";
import { RefreshCw, Upload, CheckCircle, XCircle } from "lucide-react";
import Link from "next/link";

const SOURCE_LABELS: Record<string, string> = {
  PLAID: "Plaid", SALTEDGE: "Salt Edge", WISE: "Wise", MANUAL: "Manual",
};

const TYPE_LABELS: Record<string, string> = {
  CHEQUING: "Chequing", SAVINGS: "Savings", CREDIT_CARD: "Credit Card",
  INVESTMENT: "Investment", BUSINESS_CHEQUING: "Biz Chequing", BUSINESS_CREDIT_CARD: "Biz Card",
};

interface SyncLog { syncedAt: string; status: string; error: string | null }
interface Account {
  id: string; name: string; institution: string; type: string; source: string;
  currency: string; rewardsBalance: number | null; rewardsProgram: string | null;
  syncLogs: SyncLog[];
}

export function AccountsView({ accounts: initial }: { accounts: Account[] }) {
  const router = useRouter();
  const [accounts, setAccounts] = useState(initial);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{ inserted: number; updated: number } | null>(null);

  async function handleSyncAll() {
    setSyncing(true);
    setSyncResult(null);
    const res = await fetch("/api/plaid/sync", { method: "POST" });
    const data = await res.json();
    setSyncResult({ inserted: data.inserted ?? 0, updated: data.updated ?? 0 });
    setSyncing(false);
    router.refresh();
  }

  function handlePlaidSuccess(newAccounts: unknown[]) {
    setAccounts((prev) => {
      const incoming = newAccounts as Account[];
      const existingIds = new Set(prev.map((a) => a.id));
      const fresh = incoming.filter((a) => !existingIds.has(a.id));
      return [...prev, ...fresh];
    });
    router.refresh();
  }

  const plaidAccounts = accounts.filter((a) => a.source === "PLAID");
  const manualAccounts = accounts.filter((a) => a.source !== "PLAID");

  return (
    <div className="space-y-6">
      {/* Connect + Sync buttons */}
      <PlaidLinkButton onSuccess={handlePlaidSuccess} />

      {plaidAccounts.length > 0 && (
        <Button
          variant="outline"
          className="w-full gap-2"
          onClick={handleSyncAll}
          disabled={syncing}
        >
          <RefreshCw size={15} className={syncing ? "animate-spin" : ""} />
          {syncing ? "Syncing…" : "Sync now"}
        </Button>
      )}

      {syncResult && (
        <p className="text-sm text-center text-[#00c8a0] font-medium">
          {syncResult.inserted} new · {syncResult.updated} updated
        </p>
      )}

      <Link href="/transactions/import">
        <Button variant="outline" className="w-full gap-2">
          <Upload size={15} />
          Import CSV
        </Button>
      </Link>

      {/* Account list */}
      {accounts.length === 0 ? (
        <Card className="px-4 py-10 text-center">
          <p className="text-muted-foreground text-sm">No accounts connected yet</p>
          <p className="text-xs text-muted-foreground mt-1">Connect via Plaid or import a CSV above.</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {accounts.map((account) => {
            const lastSync = account.syncLogs[0];
            return (
              <Link key={account.id} href={`/accounts/${account.id}`}>
                <Card className="px-4 py-3.5 hover:bg-muted/40 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm">{account.name}</p>
                      {lastSync && (
                        lastSync.status === "success"
                          ? <CheckCircle size={13} className="text-[#00c8a0] shrink-0" />
                          : <XCircle size={13} className="text-destructive shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      <p className="text-xs text-muted-foreground">{account.institution}</p>
                      <span className="text-muted-foreground text-xs">·</span>
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                        {TYPE_LABELS[account.type] ?? account.type}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">
                        {SOURCE_LABELS[account.source] ?? account.source}
                      </Badge>
                      {lastSync && (
                        <span className="text-[10px] text-muted-foreground">
                          synced {new Date(lastSync.syncedAt).toLocaleDateString("en-CA", { month: "short", day: "numeric" })}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-medium text-muted-foreground">{account.currency}</p>
                    {account.rewardsBalance != null && (
                      <p className="text-sm font-semibold text-[#00c8a0]">
                        {account.rewardsBalance.toLocaleString()} pts
                      </p>
                    )}
                  </div>
                </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
