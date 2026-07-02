"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Tag {
  id: string;
  name: string;
  color: string;
}

const COLORS = [
  "#00c8a0", "#3B82F6", "#F59E0B", "#EF4444", "#8B5CF6",
  "#EC4899", "#14B8A6", "#F97316", "#6B7280", "#84CC16",
];

interface Props { tags: Tag[] }

export function TagsView({ tags: initial }: Props) {
  const router = useRouter();
  const [tags, setTags] = useState(initial);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", color: COLORS[0] });
  const [loading, setLoading] = useState(false);

  async function handleAdd() {
    if (!form.name.trim()) return;
    setLoading(true);
    const res = await fetch("/api/tags", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: form.name.trim(), color: form.color }),
    });
    const tag = await res.json();
    setTags((prev) => [...prev, tag].sort((a, b) => a.name.localeCompare(b.name)));
    setForm({ name: "", color: COLORS[0] });
    setShowAdd(false);
    setLoading(false);
    router.refresh();
  }

  async function handleDelete(id: string) {
    await fetch("/api/tags", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setTags((prev) => prev.filter((t) => t.id !== id));
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {tags.length === 0 && !showAdd && (
        <Card className="px-4 py-8 text-center">
          <p className="text-muted-foreground text-sm">No tags yet</p>
          <p className="text-xs text-muted-foreground mt-1">Add a tag to start labeling transactions.</p>
        </Card>
      )}

      <div className="space-y-2">
        {tags.map((tag) => (
          <Link
            key={tag.id}
            href={`/tags/${tag.id}`}
            className="flex items-center gap-3 py-2.5 px-3 rounded-xl hover:bg-muted/50 group"
          >
            <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: tag.color }} />
            <span className="text-sm flex-1 font-medium">{tag.name}</span>
            <button
              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-muted-foreground hover:text-destructive"
              onClick={(e) => {
                e.preventDefault();
                handleDelete(tag.id);
              }}
            >
              <Trash2 size={14} />
            </button>
          </Link>
        ))}
      </div>

      {showAdd ? (
        <Card className="p-4 space-y-3">
          <p className="text-sm font-semibold">New tag</p>
          <div className="space-y-1">
            <Label className="text-xs">Name</Label>
            <Input
              placeholder="e.g. Reimbursable"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            />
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
          <Plus size={16} /> Add tag
        </Button>
      )}
    </div>
  );
}
