"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TableRow, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/format";

interface Category {
  id: string;
  name: string;
  color: string;
  parentId: string | null;
}

export interface GridTransaction {
  id: string;
  date: string;
  description: string;
  merchantName: string | null;
  amount: string;
  currency: string;
  cadEquivalent: string | null;
  notes?: string | null;
  status?: string;
  isBusiness: boolean;
  isTransfer: boolean;
  account: { name: string; institution: string };
  splits: { category: { id: string; name: string; color: string } }[];
  tags: { tag: { id: string; name: string; color: string } }[];
}

interface Props {
  transaction: GridTransaction;
  categories: Category[];
  onOpenDetail: (t: GridTransaction) => void;
}

export function TransactionGridRow({ transaction: t, categories, onOpenDetail }: Props) {
  const router = useRouter();
  const [editingCategory, setEditingCategory] = useState(false);
  const [pending, setPending] = useState(false);
  const category = t.splits[0]?.category;
  const cadAmount = Number(t.cadEquivalent ?? t.amount);
  const nativeAmount = Number(t.amount);

  async function patch(body: Record<string, unknown>) {
    setPending(true);
    await fetch(`/api/transactions/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setPending(false);
    router.refresh();
  }

  return (
    <TableRow className={pending ? "opacity-50" : undefined}>
      <TableCell>{t.account.name}</TableCell>
      <TableCell>
        {new Date(t.date).toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric" })}
      </TableCell>
      <TableCell className="max-w-[160px] truncate">
        {t.merchantName ? (
          <Link
            href={`/merchants?name=${encodeURIComponent(t.merchantName)}`}
            className="hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            {t.merchantName}
          </Link>
        ) : (
          "—"
        )}
      </TableCell>
      <TableCell
        className="max-w-[200px] truncate cursor-pointer hover:underline"
        onClick={() => onOpenDetail(t)}
      >
        {t.description}
      </TableCell>
      <TableCell>
        {editingCategory ? (
          <Select
            value={category?.id}
            onValueChange={(value) => {
              setEditingCategory(false);
              if (typeof value === "string") patch({ categoryId: value });
            }}
            onOpenChange={(open) => !open && setEditingCategory(false)}
          >
            <SelectTrigger size="sm" className="h-6 text-xs">
              <SelectValue placeholder="Select…">
                {(value: string | null) => categories.find((c) => c.id === value)?.name ?? category?.name ?? "Select…"}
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
        ) : (
          <button onClick={() => setEditingCategory(true)}>
            {category ? (
              <Badge
                variant="secondary"
                className="text-[10px] px-1.5 py-0 h-5"
                style={{ backgroundColor: category.color + "20", color: category.color }}
              >
                {category.name}
              </Badge>
            ) : (
              <span className="text-xs text-muted-foreground">Set category</span>
            )}
          </button>
        )}
      </TableCell>
      <TableCell className="text-right font-medium">{formatCurrency(cadAmount, "CAD")}</TableCell>
      <TableCell className="text-right">
        {t.currency !== "CAD" ? formatCurrency(nativeAmount, t.currency) : "—"}
      </TableCell>
      <TableCell>
        <Checkbox
          checked={t.isBusiness}
          onCheckedChange={(checked) => patch({ isBusinessOverride: checked })}
        />
      </TableCell>
      <TableCell>
        <Checkbox
          checked={t.isTransfer}
          onCheckedChange={(checked) => patch({ isTransferOverride: checked })}
        />
      </TableCell>
      <TableCell>
        <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5">
          {t.currency}
        </Badge>
      </TableCell>
      <TableCell>
        <Checkbox
          onCheckedChange={(checked) => checked && patch({ status: "IGNORED" })}
        />
      </TableCell>
    </TableRow>
  );
}
