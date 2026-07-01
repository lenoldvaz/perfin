"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatCurrency, formatDate } from "@/lib/format";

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

interface Props {
  transaction: Transaction | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TransactionDetailSheet({ transaction, open, onOpenChange }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  if (!transaction) return null;

  const amount = Number(transaction.cadEquivalent ?? transaction.amount);
  const isOriginalCurrency = transaction.currency !== "CAD";
  const isIgnored = transaction.status === "IGNORED";

  async function setStatus(status: "POSTED" | "IGNORED") {
    if (!transaction) return;
    setPending(true);
    await fetch("/api/transactions/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: transaction.id, status }),
    });
    setPending(false);
    onOpenChange(false);
    router.refresh();
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>{transaction.merchantName ?? transaction.description}</SheetTitle>
          <SheetDescription>{formatDate(transaction.date)}</SheetDescription>
        </SheetHeader>

        <div className="px-4 space-y-4 overflow-y-auto">
          <div className="text-center py-2">
            <p className="text-3xl font-bold">{formatCurrency(amount, "CAD")}</p>
            {isOriginalCurrency && (
              <p className="text-sm text-muted-foreground mt-1">
                {formatCurrency(Number(transaction.amount), transaction.currency)}
              </p>
            )}
          </div>

          <Separator />

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Account</span>
              <span className="font-medium">{transaction.account.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Institution</span>
              <span className="font-medium">{transaction.account.institution}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Description</span>
              <span className="font-medium text-right">{transaction.description}</span>
            </div>
          </div>

          {transaction.splits.length > 0 && (
            <>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-widest mb-2">
                  Category
                </p>
                <div className="space-y-1.5">
                  {transaction.splits.map((split, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <Badge
                        variant="secondary"
                        style={{
                          backgroundColor: split.category.color + "20",
                          color: split.category.color,
                        }}
                      >
                        {split.category.name}
                      </Badge>
                      <span className="font-medium">{formatCurrency(Number(split.amount), "CAD")}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {transaction.tags.length > 0 && (
            <>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-widest mb-2">Tags</p>
                <div className="flex flex-wrap gap-1.5">
                  {transaction.tags.map(({ tag }) => (
                    <Badge
                      key={tag.name}
                      variant="outline"
                      style={{ borderColor: tag.color, color: tag.color }}
                    >
                      {tag.name}
                    </Badge>
                  ))}
                </div>
              </div>
            </>
          )}

          {transaction.notes && (
            <>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-widest mb-2">Notes</p>
                <p className="text-sm">{transaction.notes}</p>
              </div>
            </>
          )}
        </div>

        <SheetFooter>
          {isIgnored ? (
            <Button variant="outline" disabled={pending} onClick={() => setStatus("POSTED")}>
              Restore transaction
            </Button>
          ) : (
            <Button variant="outline" disabled={pending} onClick={() => setStatus("IGNORED")}>
              Ignore transaction
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
