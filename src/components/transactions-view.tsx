"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/format";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { TransactionDetailSheet } from "@/components/transaction-detail-sheet";

interface Transaction {
  id: string;
  date: string;
  description: string;
  merchantName: string | null;
  amount: string;
  currency: string;
  cadEquivalent: string | null;
  notes?: string | null;
  status?: string;
  account: { name: string; institution: string };
  splits: { category: { name: string; color: string }; amount: string; note?: string | null }[];
  tags: { tag: { name: string; color: string } }[];
}

interface Account {
  id: string;
  name: string;
  institution: string;
}

interface Props {
  transactions: Transaction[];
  accounts: Account[];
  currentMonth: string;
}

export function TransactionsView({ transactions, accounts, currentMonth }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [selected, setSelected] = useState<Transaction | null>(null);

  const [year, month] = currentMonth.split("-").map(Number);
  const monthLabel = new Date(year, month - 1, 1).toLocaleDateString("en-CA", {
    month: "long",
    year: "numeric",
  });

  function navigate(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v == null) params.delete(k);
      else params.set(k, v);
    }
    router.push(`${pathname}?${params.toString()}`);
  }

  function prevMonth() {
    const d = new Date(year, month - 2, 1);
    navigate({ month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` });
  }

  function nextMonth() {
    const d = new Date(year, month, 1);
    navigate({ month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` });
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    navigate({ search: search || null });
  }

  let income = 0;
  let expense = 0;
  for (const t of transactions) {
    const amount = Number(t.cadEquivalent ?? t.amount);
    // Plaid sign convention: positive = expense, negative = income.
    if (amount < 0) income += -amount;
    else expense += amount;
  }
  const net = income - expense;

  return (
    <div className="space-y-4">
      {/* Month picker */}
      <div className="flex items-center justify-between">
        <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
          <ChevronLeft size={20} />
        </button>
        <span className="font-semibold text-sm">{monthLabel}</span>
        <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-3 gap-2">
        <Card className="px-3 py-2.5 text-center">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest">In</p>
          <p className="text-sm font-semibold mt-0.5 truncate">{formatCurrency(income, "CAD")}</p>
        </Card>
        <Card className="px-3 py-2.5 text-center">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Out</p>
          <p className="text-sm font-semibold mt-0.5 truncate">{formatCurrency(expense, "CAD")}</p>
        </Card>
        <Card className="px-3 py-2.5 text-center">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Count</p>
          <p className="text-sm font-semibold mt-0.5 truncate">{transactions.length}</p>
        </Card>
      </div>

      {/* Total */}
      <div className="text-center py-2">
        <p className="text-xs text-muted-foreground uppercase tracking-widest">Total spent</p>
        <p className="text-3xl font-bold mt-0.5">{formatCurrency(net, "CAD")}</p>
      </div>

      {/* Account filter */}
      {accounts.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => navigate({ account: null })}
            className={`shrink-0 text-xs px-3 py-1.5 rounded-full border transition-colors ${
              !searchParams.get("account")
                ? "bg-[#00c8a0] text-black border-[#00c8a0] font-semibold"
                : "border-border text-muted-foreground"
            }`}
          >
            All
          </button>
          {accounts.map((a) => (
            <button
              key={a.id}
              onClick={() => navigate({ account: a.id })}
              className={`shrink-0 text-xs px-3 py-1.5 rounded-full border transition-colors ${
                searchParams.get("account") === a.id
                  ? "bg-[#00c8a0] text-black border-[#00c8a0] font-semibold"
                  : "border-border text-muted-foreground"
              }`}
            >
              {a.name}
            </button>
          ))}
        </div>
      )}

      {/* Search */}
      <form onSubmit={handleSearch} className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search transactions…"
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onBlur={handleSearch as unknown as React.FocusEventHandler}
        />
      </form>

      {/* Transaction list */}
      {transactions.length === 0 ? (
        <Card className="px-4 py-10 text-center">
          <p className="text-muted-foreground text-sm">No transactions found</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {transactions.map((t) => {
            const category = t.splits[0]?.category;
            const amount = Number(t.cadEquivalent ?? t.amount);
            const isOriginalCurrency = t.currency !== "CAD";
            return (
              <Card
                key={t.id}
                className="px-4 py-3 cursor-pointer hover:bg-muted/40 transition-colors"
                onClick={() => setSelected(t)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate">
                      {t.merchantName ?? t.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <p className="text-xs text-muted-foreground">
                        {new Date(t.date).toLocaleDateString("en-CA", {
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                      <span className="text-muted-foreground text-xs">·</span>
                      <p className="text-xs text-muted-foreground">{t.account.name}</p>
                      {category && (
                        <Badge
                          variant="secondary"
                          className="text-[10px] px-1.5 py-0 h-4"
                          style={{
                            backgroundColor: category.color + "20",
                            color: category.color,
                          }}
                        >
                          {category.name}
                        </Badge>
                      )}
                      {t.tags.map(({ tag }) => (
                        <Badge
                          key={tag.name}
                          variant="outline"
                          className="text-[10px] px-1.5 py-0 h-4"
                          style={{ borderColor: tag.color, color: tag.color }}
                        >
                          {tag.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold text-sm">{formatCurrency(amount, "CAD")}</p>
                    {isOriginalCurrency && (
                      <p className="text-xs text-muted-foreground">
                        {formatCurrency(Number(t.amount), t.currency)}
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <TransactionDetailSheet
        transaction={selected}
        open={selected != null}
        onOpenChange={(open) => !open && setSelected(null)}
      />
    </div>
  );
}
