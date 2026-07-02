"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Category {
  id: string;
  name: string;
  parentId: string | null;
  color: string;
  icon: string | null;
}

const COLORS = [
  "#00c8a0", "#3B82F6", "#F59E0B", "#EF4444", "#8B5CF6",
  "#EC4899", "#14B8A6", "#F97316", "#6B7280", "#84CC16",
];

interface Props { categories: Category[] }

export function CategoriesView({ categories: initial }: Props) {
  const router = useRouter();
  const [categories, setCategories] = useState(initial);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", parentId: "", color: COLORS[0] });
  const [loading, setLoading] = useState(false);

  const roots = categories.filter((c) => !c.parentId);
  const level2 = (parentId: string) => categories.filter((c) => c.parentId === parentId);
  const level3 = (parentId: string) => categories.filter((c) => c.parentId === parentId);

  // Flatten for parent selector — only roots and level-2 are valid parents (max 3 levels)
  const level2Ids = new Set(categories.filter((c) => c.parentId && roots.some((r) => r.id === c.parentId)).map((c) => c.id));
  const validParents = categories.filter((c) => !c.parentId || !level2Ids.has(c.id) ? true : false);

  async function handleAdd() {
    if (!form.name.trim()) return;
    setLoading(true);
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: form.name, parentId: form.parentId || null, color: form.color }),
    });
    const cat = await res.json();
    setCategories((prev) => [...prev, cat]);
    setForm({ name: "", parentId: "", color: COLORS[0] });
    setShowAdd(false);
    setLoading(false);
    router.refresh();
  }

  async function handleDelete(id: string) {
    const hasChildren = categories.some((c) => c.parentId === id);
    if (hasChildren) { alert("Delete child categories first."); return; }
    await fetch("/api/categories", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setCategories((prev) => prev.filter((c) => c.id !== id));
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {roots.length === 0 && !showAdd && (
        <Card className="px-4 py-8 text-center">
          <p className="text-muted-foreground text-sm">No categories yet</p>
          <p className="text-xs text-muted-foreground mt-1">Add your first category to start organizing transactions.</p>
        </Card>
      )}

      {/* Category tree */}
      <div className="space-y-2">
        {roots.map((root) => (
          <div key={root.id}>
            <CategoryRow cat={root} depth={0} onDelete={handleDelete} />
            {level2(root.id).map((l2) => (
              <div key={l2.id}>
                <CategoryRow cat={l2} depth={1} onDelete={handleDelete} />
                {level3(l2.id).map((l3) => (
                  <CategoryRow key={l3.id} cat={l3} depth={2} onDelete={handleDelete} />
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Add form */}
      {showAdd ? (
        <Card className="p-4 space-y-3">
          <p className="text-sm font-semibold">New category</p>
          <div className="space-y-1">
            <Label className="text-xs">Name</Label>
            <Input
              placeholder="e.g. Groceries"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Parent category (optional)</Label>
            <Select value={form.parentId} onValueChange={(v) => setForm((p) => ({ ...p, parentId: v ?? "" }))}>
              <SelectTrigger className="text-sm"><SelectValue placeholder="Top-level category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">— No parent (top-level) —</SelectItem>
                {validParents.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Color</Label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map((c) => (
                <button
                  key={c}
                  className={`w-7 h-7 rounded-full border-2 transition-all ${form.color === c ? "border-foreground scale-110" : "border-transparent"}`}
                  style={{ backgroundColor: c }}
                  onClick={() => setForm((p) => ({ ...p, color: c }))}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="flex-1" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button size="sm" className="flex-1 bg-[#00c8a0] hover:bg-[#00b090] text-black font-semibold" onClick={handleAdd} disabled={loading}>
              {loading ? "Adding…" : "Add"}
            </Button>
          </div>
        </Card>
      ) : (
        <Button variant="outline" className="w-full gap-2" onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Add category
        </Button>
      )}
    </div>
  );
}

function CategoryRow({ cat, depth, onDelete }: { cat: Category; depth: number; onDelete: (id: string) => void }) {
  return (
    <Link
      href={`/categories/${cat.id}`}
      className="flex items-center gap-3 py-2.5 px-3 rounded-xl hover:bg-muted/50 group"
      style={{ paddingLeft: `${depth * 20 + 12}px` }}
    >
      {depth > 0 && <ChevronRight size={12} className="text-muted-foreground shrink-0" />}
      <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
      <span className="text-sm flex-1 font-medium">{cat.name}</span>
      <button
        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-muted-foreground hover:text-destructive"
        onClick={(e) => {
          e.preventDefault();
          onDelete(cat.id);
        }}
      >
        <Trash2 size={14} />
      </button>
    </Link>
  );
}
