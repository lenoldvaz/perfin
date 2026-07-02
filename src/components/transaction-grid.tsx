"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableHeader, TableBody, TableRow, TableHead } from "@/components/ui/table";
import { formatCurrency } from "@/lib/format";
import { Search } from "lucide-react";
import { TransactionDetailSheet } from "@/components/transaction-detail-sheet";
import { TransactionGridRow, type GridTransaction } from "@/components/transaction-grid-row";
import { DateRangePicker } from "@/components/date-range-picker";
import { selectableCategories } from "@/lib/categories";

interface Account {
  id: string;
  name: string;
  institution: string;
  currency: string;
}

interface Category {
  id: string;
  name: string;
  color: string;
  parentId: string | null;
}

interface Tag {
  id: string;
  name: string;
  color: string;
}

interface CurrencyTotals {
  incomeCad: number;
  expenseCad: number;
  byCurrency: Record<string, { income: number; expense: number }>;
}

interface Props {
  transactions: GridTransaction[];
  accounts: Account[];
  categories: Category[];
  allTags?: Tag[];
  from: string;
  to: string;
  currencyFilter: string;
  currencyTotals: CurrencyTotals;
}

const CURRENCY_FLAGS: Record<string, string> = {
  CAD: "🇨🇦",
  USD: "🇺🇸",
  INR: "🇮🇳",
  GBP: "🇬🇧",
  EUR: "🇪🇺",
};

export function TransactionGridView({
  transactions,
  accounts,
  categories,
  allTags = [],
  from,
  to,
  currencyFilter,
  currencyTotals,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = transactions.find((t) => t.id === selectedId) ?? null;

  function navigate(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v == null) params.delete(k);
      else params.set(k, v);
    }
    router.push(`${pathname}?${params.toString()}`);
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    navigate({ search: search || null });
  }

  const currencies = Object.keys(currencyTotals.byCurrency);
  const flatCategories = selectableCategories(categories);

  return (
    <div className="space-y-4">
      {/* Currency + date range selectors */}
      <div className="flex flex-wrap items-center gap-2">
        <Select value={currencyFilter} onValueChange={(v) => typeof v === "string" && navigate({ currency: v === "ALL" ? null : v })}>
          <SelectTrigger size="sm" className="w-24">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All</SelectItem>
            {["CAD", "USD", "INR", "GBP", "EUR"].map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DateRangePicker
          from={new Date(from)}
          to={new Date(to)}
          onChange={(range) =>
            navigate({
              from: range.from.toISOString().slice(0, 10),
              to: range.to.toISOString().slice(0, 10),
            })
          }
        />
      </div>

      {/* Income / Expense overview with per-currency breakdown */}
      <div className="grid grid-cols-2 gap-2">
        <Card className="px-3 py-3">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Total Income</p>
          <p className="text-xl font-bold mt-0.5">{formatCurrency(currencyTotals.incomeCad, "CAD")}</p>
          <div className="mt-1.5 space-y-0.5">
            {currencies.map((c) => (
              <p key={c} className="text-xs text-muted-foreground">
                {CURRENCY_FLAGS[c] ?? ""} {formatCurrency(currencyTotals.byCurrency[c].income, c)}
              </p>
            ))}
          </div>
        </Card>
        <Card className="px-3 py-3">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Total Expense</p>
          <p className="text-xl font-bold mt-0.5">{formatCurrency(currencyTotals.expenseCad, "CAD")}</p>
          <div className="mt-1.5 space-y-0.5">
            {currencies.map((c) => (
              <p key={c} className="text-xs text-muted-foreground">
                {CURRENCY_FLAGS[c] ?? ""} {formatCurrency(currencyTotals.byCurrency[c].expense, c)}
              </p>
            ))}
          </div>
        </Card>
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

      {transactions.length === 0 ? (
        <Card className="px-4 py-10 text-center">
          <p className="text-muted-foreground text-sm">No transactions found</p>
        </Card>
      ) : (
        <>
          {/* Desktop data grid */}
          <Card className="hidden md:block p-0 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bank account</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Merchant</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">CAD</TableHead>
                  <TableHead className="text-right">Native</TableHead>
                  <TableHead>Business</TableHead>
                  <TableHead>Transfer</TableHead>
                  <TableHead>Currency</TableHead>
                  <TableHead>Ignore</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((t) => (
                  <TransactionGridRow
                    key={t.id}
                    transaction={t}
                    categories={flatCategories}
                    onOpenDetail={(t) => setSelectedId(t.id)}
                  />
                ))}
              </TableBody>
            </Table>
          </Card>

          {/* Mobile card fallback */}
          <div className="md:hidden space-y-2">
            {transactions.map((t) => {
              const category = t.splits[0]?.category;
              const amount = Number(t.cadEquivalent ?? t.amount);
              const isOriginalCurrency = t.currency !== "CAD";
              return (
                <Card
                  key={t.id}
                  className="px-4 py-3 cursor-pointer hover:bg-muted/40 transition-colors"
                  onClick={() => setSelectedId(t.id)}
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
                            style={{ backgroundColor: category.color + "20", color: category.color }}
                          >
                            {category.name}
                          </Badge>
                        )}
                        {t.isBusiness && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">
                            Business
                          </Badge>
                        )}
                        {t.isTransfer && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">
                            Transfer
                          </Badge>
                        )}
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
        </>
      )}

      <TransactionDetailSheet
        transaction={selected}
        open={selected != null}
        onOpenChange={(open) => !open && setSelectedId(null)}
        categories={flatCategories}
        allTags={allTags}
      />
    </div>
  );
}
