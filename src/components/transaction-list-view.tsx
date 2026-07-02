"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/format";
import { TransactionDetailSheet } from "@/components/transaction-detail-sheet";

interface Category {
  id: string;
  name: string;
  color: string;
  parentId: string | null;
}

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
  isBusiness?: boolean;
  isTransfer?: boolean;
  account: { name: string; institution: string };
  splits: { category: { id?: string; name: string; color: string }; amount?: string; note?: string | null }[];
  tags: { tag: { id?: string; name: string; color: string } }[];
}

interface Props {
  transactions: Transaction[];
  emptyMessage?: string;
  categories?: Category[];
  allTags?: { id: string; name: string; color: string }[];
}

export function TransactionListView({
  transactions,
  emptyMessage = "No transactions found",
  categories = [],
  allTags = [],
}: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = transactions.find((t) => t.id === selectedId) ?? null;

  if (transactions.length === 0) {
    return (
      <Card className="px-4 py-10 text-center">
        <p className="text-muted-foreground text-sm">{emptyMessage}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-2">
      {transactions.map((t) => {
        const category = t.splits[0]?.category;
        const amount = Number(t.cadEquivalent ?? t.amount);
        return (
          <Card
            key={t.id}
            className="px-4 py-3 cursor-pointer hover:bg-muted/40 transition-colors"
            onClick={() => setSelectedId(t.id)}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-sm truncate">{t.merchantName ?? t.description}</p>
                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                  <p className="text-xs text-muted-foreground">
                    {new Date(t.date).toLocaleDateString("en-CA", { month: "short", day: "numeric" })}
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
              <p className="font-semibold text-sm shrink-0">{formatCurrency(amount, "CAD")}</p>
            </div>
          </Card>
        );
      })}

      <TransactionDetailSheet
        transaction={selected}
        open={selected != null}
        onOpenChange={(open) => !open && setSelectedId(null)}
        categories={categories}
        allTags={allTags}
      />
    </div>
  );
}
