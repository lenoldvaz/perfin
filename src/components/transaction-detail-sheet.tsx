"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, formatDate } from "@/lib/format";
import { Plus, X } from "lucide-react";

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
  transaction: Transaction | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories?: Category[];
  allTags?: Tag[];
}

export function TransactionDetailSheet({
  transaction,
  open,
  onOpenChange,
  categories = [],
  allTags = [],
}: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [addingTag, setAddingTag] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  if (!transaction) return null;

  const amount = Number(transaction.cadEquivalent ?? transaction.amount);
  const isOriginalCurrency = transaction.currency !== "CAD";
  const isIgnored = transaction.status === "IGNORED";

  async function patch(body: Record<string, unknown>) {
    if (!transaction) return;
    setPending(true);
    await fetch(`/api/transactions/${transaction.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setPending(false);
    router.refresh();
  }

  async function setStatus(status: "POSTED" | "IGNORED") {
    await patch({ status });
    onOpenChange(false);
  }

  async function addExistingTag(tagId: string) {
    await patch({ addTagId: tagId });
    setAddingTag(false);
  }

  async function removeTag(tagId: string) {
    await patch({ removeTagId: tagId });
  }

  async function createAndAddTag() {
    if (!newTagName.trim()) return;
    setPending(true);
    const res = await fetch("/api/tags", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newTagName.trim() }),
    });
    const tag = await res.json();
    setPending(false);
    setNewTagName("");
    if (tag?.id) await addExistingTag(tag.id);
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
            {transaction.merchantName && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Merchant</span>
                <Link
                  href={`/merchants?name=${encodeURIComponent(transaction.merchantName)}`}
                  className="font-medium text-right hover:underline text-[#00c8a0]"
                >
                  {transaction.merchantName}
                </Link>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Description</span>
              <span className="font-medium text-right">{transaction.description}</span>
            </div>
          </div>

          {categories.length > 0 && (
            <>
              <Separator />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Business</span>
                <Checkbox
                  checked={transaction.isBusiness ?? false}
                  disabled={pending}
                  onCheckedChange={(checked) => patch({ isBusinessOverride: checked })}
                />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Transfer (excluded from totals)</span>
                <Checkbox
                  checked={transaction.isTransfer ?? false}
                  disabled={pending}
                  onCheckedChange={(checked) => patch({ isTransferOverride: checked })}
                />
              </div>
            </>
          )}

          {categories.length > 0 ? (
            <>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-widest mb-2">
                  Category
                </p>
                <Select
                  value={transaction.splits[0]?.category.id}
                  onValueChange={(value) => typeof value === "string" && patch({ categoryId: value })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Set category">
                      {(value: string | null) =>
                        categories.find((c) => c.id === value)?.name ??
                        transaction.splits[0]?.category.name ??
                        "Set category"
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          ) : transaction.splits.length > 0 && (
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
                      {split.amount != null && (
                        <span className="font-medium">{formatCurrency(Number(split.amount), "CAD")}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          <Separator />
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-widest mb-2">Tags</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {transaction.tags.map(({ tag }) => (
                <Badge
                  key={tag.id ?? tag.name}
                  variant="outline"
                  className="gap-1 pr-1"
                  style={{ borderColor: tag.color, color: tag.color }}
                >
                  {tag.name}
                  {tag.id && (
                    <button onClick={() => removeTag(tag.id!)} disabled={pending}>
                      <X size={12} />
                    </button>
                  )}
                </Badge>
              ))}

              {addingTag ? (
                <div className="flex items-center gap-1.5 w-full mt-1">
                  <Input
                    autoFocus
                    placeholder="New tag name…"
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && createAndAddTag()}
                    className="h-7 text-xs flex-1"
                  />
                  <Button size="sm" disabled={pending} onClick={createAndAddTag}>
                    Add
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setAddingTag(false)}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <button
                  onClick={() => setAddingTag(true)}
                  className="flex items-center gap-1 text-xs text-muted-foreground border border-dashed border-border rounded-full px-2 py-0.5 hover:text-foreground hover:border-foreground"
                >
                  <Plus size={12} /> Add
                </button>
              )}
            </div>

            {addingTag && allTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {allTags
                  .filter((t) => !transaction.tags.some(({ tag }) => tag.id === t.id))
                  .map((t) => (
                    <button key={t.id} onClick={() => addExistingTag(t.id)} disabled={pending}>
                      <Badge variant="outline" style={{ borderColor: t.color, color: t.color }}>
                        {t.name}
                      </Badge>
                    </button>
                  ))}
              </div>
            )}
          </div>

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
