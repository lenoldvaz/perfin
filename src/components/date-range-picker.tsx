"use client";

import { useState } from "react";
import { DayPicker, type DateRange } from "react-day-picker";
import "react-day-picker/style.css";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { CalendarDays } from "lucide-react";

interface Props {
  from: Date;
  to: Date;
  onChange: (range: { from: Date; to: Date }) => void;
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

export function DateRangePicker({ from, to, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>({ from, to });

  const presets: { label: string; range: { from: Date; to: Date } }[] = [
    { label: "This month", range: { from: startOfMonth(new Date()), to: new Date() } },
    {
      label: "Last month",
      range: {
        from: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1),
        to: new Date(new Date().getFullYear(), new Date().getMonth(), 0),
      },
    },
    { label: "Last 90 days", range: { from: daysAgo(90), to: new Date() } },
    { label: "Year to date", range: { from: new Date(new Date().getFullYear(), 0, 1), to: new Date() } },
  ];

  function apply(range: { from: Date; to: Date }) {
    onChange(range);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button variant="outline" size="sm" className="gap-1.5">
            <CalendarDays size={14} />
            {formatDate(from)} – {formatDate(to)}
          </Button>
        }
      />
      <PopoverContent className="w-auto p-3">
        <div className="flex gap-3">
          <div className="flex flex-col gap-1 pr-3 border-r border-border">
            {presets.map((p) => (
              <button
                key={p.label}
                onClick={() => apply(p.range)}
                className="text-left text-xs px-2 py-1.5 rounded-md hover:bg-muted whitespace-nowrap"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div>
            <DayPicker
              mode="range"
              selected={draft}
              onSelect={setDraft}
              defaultMonth={from}
              numberOfMonths={2}
            />
            <div className="flex justify-end gap-2 mt-2">
              <Button
                size="sm"
                disabled={!draft?.from || !draft?.to}
                onClick={() => draft?.from && draft?.to && apply({ from: draft.from, to: draft.to })}
              >
                Apply
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
