"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Play, ChevronDown, ChevronUp } from "lucide-react";

interface Condition {
  field: string;
  operator: string;
  value: string;
}

interface Rule {
  id: string;
  name: string;
  priority: number;
  conditions: { logic: "AND" | "OR"; items: Condition[] };
  categoryId: string | null;
  tagIds: string[];
  autoApply: boolean;
  isActive: boolean;
  category: { name: string; color: string } | null;
}

interface Category { id: string; name: string; color: string; parentId: string | null }
interface Tag { id: string; name: string; color: string }

interface Props {
  rules: Rule[];
  categories: Category[];
  tags: Tag[];
}

const FIELDS = [
  { value: "merchant", label: "Merchant name" },
  { value: "description", label: "Description" },
  { value: "amount", label: "Amount" },
  { value: "currency", label: "Currency" },
];

const OPERATORS = [
  { value: "contains", label: "contains" },
  { value: "not_contains", label: "does not contain" },
  { value: "equals", label: "equals" },
  { value: "gt", label: "is greater than" },
  { value: "lt", label: "is less than" },
  { value: "regex", label: "matches regex" },
];

const emptyCondition = (): Condition => ({ field: "merchant", operator: "contains", value: "" });

export function RulesView({ rules: initial, categories, tags }: Props) {
  const router = useRouter();
  const [rules, setRules] = useState(initial);
  const [showAdd, setShowAdd] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applyResult, setApplyResult] = useState<{ applied: number; total: number } | null>(null);
  const [form, setForm] = useState({
    name: "",
    logic: "AND" as "AND" | "OR",
    conditions: [emptyCondition()],
    categoryId: "",
    tagIds: [] as string[],
    autoApply: true,
  });

  async function handleAdd() {
    if (!form.name.trim() || !form.conditions.every((c) => c.value.trim())) return;
    const res = await fetch("/api/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        conditions: { logic: form.logic, items: form.conditions },
        categoryId: form.categoryId || null,
        tagIds: form.tagIds,
        autoApply: form.autoApply,
        priority: rules.length,
      }),
    });
    const rule = await res.json();
    setRules((prev) => [...prev, rule]);
    setForm({ name: "", logic: "AND", conditions: [emptyCondition()], categoryId: "", tagIds: [], autoApply: true });
    setShowAdd(false);
    router.refresh();
  }

  async function handleDelete(id: string) {
    await fetch("/api/rules", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setRules((prev) => prev.filter((r) => r.id !== id));
  }

  async function handleApplyAll() {
    setApplying(true);
    setApplyResult(null);
    const res = await fetch("/api/rules/apply", { method: "POST" });
    const data = await res.json();
    setApplyResult(data);
    setApplying(false);
    router.refresh();
  }

  function updateCondition(i: number, field: keyof Condition, value: string) {
    setForm((prev) => {
      const conditions = [...prev.conditions];
      conditions[i] = { ...conditions[i], [field]: value };
      return { ...prev, conditions };
    });
  }

  const categoryPath = (cat: Category) => {
    const parent = categories.find((c) => c.id === cat.parentId);
    return parent ? `${parent.name} › ${cat.name}` : cat.name;
  };

  return (
    <div className="space-y-4">
      {/* Apply all button */}
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          className="gap-2 flex-1"
          onClick={handleApplyAll}
          disabled={applying || rules.length === 0}
        >
          <Play size={14} />
          {applying ? "Applying…" : "Apply rules to all transactions"}
        </Button>
      </div>

      {applyResult && (
        <div className="text-sm text-center text-[#00c8a0] font-medium">
          {applyResult.applied} transactions categorized out of {applyResult.total} uncategorized
        </div>
      )}

      {/* Rule list */}
      {rules.length === 0 && !showAdd && (
        <Card className="px-4 py-8 text-center">
          <p className="text-muted-foreground text-sm">No rules yet</p>
          <p className="text-xs text-muted-foreground mt-1">Create rules to automatically categorize transactions.</p>
        </Card>
      )}

      <div className="space-y-2">
        {rules.map((rule, i) => (
          <Card key={rule.id} className="px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-mono">#{i + 1}</span>
                  <p className="text-sm font-semibold">{rule.name}</p>
                  {rule.autoApply && <Badge className="text-[10px] px-1.5 py-0 bg-[#00c8a0]/20 text-[#00c8a0] border-0">auto</Badge>}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(rule.conditions as { logic: string; items: Condition[] }).items.map((c, j) => (
                    <span key={j} className="text-xs bg-muted px-2 py-0.5 rounded-md">
                      {j > 0 && <span className="text-muted-foreground mr-1">{(rule.conditions as { logic: string }).logic}</span>}
                      {c.field} {c.operator} <strong>{c.value}</strong>
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {rule.category && (
                    <Badge variant="secondary" style={{ backgroundColor: rule.category.color + "20", color: rule.category.color }} className="border-0 text-xs">
                      {rule.category.name}
                    </Badge>
                  )}
                  {rule.tagIds.map((tid) => {
                    const tag = tags.find((t) => t.id === tid);
                    return tag ? (
                      <Badge key={tid} variant="outline" className="text-xs" style={{ borderColor: tag.color, color: tag.color }}>
                        {tag.name}
                      </Badge>
                    ) : null;
                  })}
                </div>
              </div>
              <button className="p-1 text-muted-foreground hover:text-destructive shrink-0" onClick={() => handleDelete(rule.id)}>
                <Trash2 size={15} />
              </button>
            </div>
          </Card>
        ))}
      </div>

      {/* Add rule form */}
      {showAdd ? (
        <Card className="p-4 space-y-4">
          <p className="text-sm font-semibold">New rule</p>

          <div className="space-y-1">
            <Label className="text-xs">Rule name</Label>
            <Input placeholder="e.g. Tim Hortons → Coffee" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label className="text-xs">Conditions</Label>
              <Select value={form.logic} onValueChange={(v) => v && setForm((p) => ({ ...p, logic: v as "AND" | "OR" }))}>
                <SelectTrigger className="h-6 w-16 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="AND">ALL</SelectItem>
                  <SelectItem value="OR">ANY</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-xs text-muted-foreground">must match</span>
            </div>

            {form.conditions.map((cond, i) => (
              <div key={i} className="flex gap-2 items-center">
                <Select value={cond.field} onValueChange={(v) => v && updateCondition(i, "field", v)}>
                  <SelectTrigger className="h-8 text-xs flex-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{FIELDS.map((f) => <SelectItem key={f.value} value={f.value} className="text-xs">{f.label}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={cond.operator} onValueChange={(v) => v && updateCondition(i, "operator", v)}>
                  <SelectTrigger className="h-8 text-xs flex-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{OPERATORS.map((o) => <SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>)}</SelectContent>
                </Select>
                <Input
                  className="h-8 text-xs flex-1"
                  placeholder="value"
                  value={cond.value}
                  onChange={(e) => updateCondition(i, "value", e.target.value)}
                />
                {form.conditions.length > 1 && (
                  <button className="text-muted-foreground hover:text-destructive" onClick={() => setForm((p) => ({ ...p, conditions: p.conditions.filter((_, j) => j !== i) }))}>
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))}
            <button
              className="text-xs text-[#00c8a0] flex items-center gap-1"
              onClick={() => setForm((p) => ({ ...p, conditions: [...p.conditions, emptyCondition()] }))}
            >
              <Plus size={12} /> Add condition
            </button>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Set category</Label>
            <Select value={form.categoryId} onValueChange={(v) => setForm((p) => ({ ...p, categoryId: v ?? "" }))}>
              <SelectTrigger className="text-sm"><SelectValue placeholder="Choose category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">— No category —</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: c.color }} />
                      {categoryPath(c)}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="flex-1" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button size="sm" className="flex-1 bg-[#00c8a0] hover:bg-[#00b090] text-black font-semibold" onClick={handleAdd}>
              Save rule
            </Button>
          </div>
        </Card>
      ) : (
        <Button variant="outline" className="w-full gap-2" onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Add rule
        </Button>
      )}
    </div>
  );
}
