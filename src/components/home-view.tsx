"use client";

import { formatCurrency } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Transaction {
  id: string;
  date: string;
  description: string;
  merchantName: string | null;
  amount: string;
  currency: string;
  cadEquivalent: string | null;
  splits: { category: { name: string; color: string } }[];
}

interface Account {
  id: string;
  name: string;
  institution: string;
  currency: string;
  rewardsBalance: number | null;
  rewardsProgram: string | null;
}

interface Props {
  user: { name: string };
  totalSpend: number;
  recentTransactions: Transaction[];
  accounts: Account[];
}

export function HomeView({ user, totalSpend, recentTransactions, accounts }: Props) {
  const firstName = user.name.split(" ")[0];

  return (
    <div className="px-4 pt-12 pb-4 space-y-8">
      {/* Header */}
      <div>
        <p className="text-muted-foreground text-sm">Good to see you,</p>
        <h1 className="text-2xl font-bold tracking-tight">{firstName}</h1>
      </div>

      {/* Big spend number */}
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground uppercase tracking-widest font-medium">
          Spent this month
        </p>
        <p className="text-5xl font-bold tracking-tight">
          {formatCurrency(totalSpend, "CAD")}
        </p>
      </div>

      {/* Accounts summary */}
      {accounts.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-3">Accounts</h2>
          <div className="space-y-2">
            {accounts.map((account) => (
              <Card key={account.id} className="px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm">{account.name}</p>
                  <p className="text-xs text-muted-foreground">{account.institution}</p>
                </div>
                {account.rewardsBalance != null && (
                  <div className="text-right">
                    <p className="text-sm font-semibold text-[#00c8a0]">
                      {account.rewardsBalance.toLocaleString()} pts
                    </p>
                    {account.rewardsProgram && (
                      <p className="text-xs text-muted-foreground">{account.rewardsProgram}</p>
                    )}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Recent transactions */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground mb-3">Recent</h2>
        {recentTransactions.length === 0 ? (
          <Card className="px-4 py-8 text-center">
            <p className="text-muted-foreground text-sm">No transactions yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Connect an account or import a CSV to get started
            </p>
          </Card>
        ) : (
          <div className="space-y-2">
            {recentTransactions.map((t) => {
              const category = t.splits[0]?.category;
              const amount = Number(t.cadEquivalent ?? t.amount);
              return (
                <Card key={t.id} className="px-4 py-3 flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate">
                      {t.merchantName ?? t.description}
                    </p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <p className="text-xs text-muted-foreground">
                        {new Date(t.date).toLocaleDateString("en-CA", {
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                      {category && (
                        <Badge
                          variant="secondary"
                          className="text-[10px] px-1.5 py-0"
                          style={{ backgroundColor: category.color + "20", color: category.color }}
                        >
                          {category.name}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <p className="font-semibold text-sm ml-3 shrink-0">
                    {formatCurrency(amount, "CAD")}
                  </p>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
