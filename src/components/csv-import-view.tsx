"use client";

import { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Upload, CheckCircle, AlertCircle, ChevronRight, Plus, X } from "lucide-react";
import { formatCurrency } from "@/lib/format";

interface Account {
  id: string;
  name: string;
  institution: string;
  currency: string;
}

interface Props {
  accounts: Account[];
}

type Step = "upload" | "map" | "preview" | "done";

const FIELD_OPTIONS = [
  { value: "date", label: "Date" },
  { value: "description", label: "Description / Narration" },
  { value: "amount", label: "Amount (single column)" },
  { value: "debit", label: "Debit (money out)" },
  { value: "credit", label: "Credit (money in)" },
  { value: "merchantName", label: "Merchant Name (optional)" },
  { value: "currency", label: "Currency (optional)" },
  { value: "ignore", label: "— Ignore this column —" },
];

const ACCOUNT_TYPES = [
  { value: "CHEQUING", label: "Chequing" },
  { value: "SAVINGS", label: "Savings" },
  { value: "CREDIT_CARD", label: "Credit Card" },
  { value: "INVESTMENT", label: "Investment" },
  { value: "BUSINESS_CHEQUING", label: "Business Chequing" },
  { value: "BUSINESS_CREDIT_CARD", label: "Business Credit Card" },
];

const CURRENCIES = ["CAD", "USD", "INR", "GBP", "EUR"];

function parseCSV(text: string): { headers: string[]; rows: string[][] } {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return { headers: [], rows: [] };

  function parseLine(line: string): string[] {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
        else inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  }

  const headers = parseLine(lines[0]);
  const rows = lines.slice(1).map(parseLine).filter((r) => r.some((c) => c !== ""));
  return { headers, rows };
}

function autoDetectMapping(headers: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  headers.forEach((h, i) => {
    const lower = h.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (/date|txndate|transdate|valuedate/.test(lower)) mapping[i] = "date";
    else if (/description|narration|details|particular|memo|reference/.test(lower)) mapping[i] = "description";
    else if (/debit|withdrawal|dr/.test(lower)) mapping[i] = "debit";
    else if (/credit|deposit|cr/.test(lower)) mapping[i] = "credit";
    else if (/amount|amt/.test(lower) && !mapping[i]) mapping[i] = "amount";
    else if (/merchant|payee/.test(lower)) mapping[i] = "merchantName";
    else if (/currency|ccy/.test(lower)) mapping[i] = "currency";
    else mapping[i] = "ignore";
  });
  return mapping;
}

interface ParsedRow {
  date: string;
  description: string;
  amount: number;
  currency: string;
  merchantName?: string;
  valid: boolean;
  error?: string;
}

function applyMapping(
  rows: string[][],
  headers: string[],
  mapping: Record<string, string>,
  defaultCurrency: string
): ParsedRow[] {
  return rows.map((row) => {
    const get = (field: string) => {
      const idx = Object.entries(mapping).find(([, v]) => v === field)?.[0];
      return idx !== undefined ? row[Number(idx)]?.trim() ?? "" : "";
    };

    const dateStr = get("date");
    const description = get("description");
    const merchantName = get("merchantName") || undefined;
    const currency = get("currency") || defaultCurrency;

    let amount = 0;
    if (mapping[headers.findIndex((_, i) => mapping[i] === "amount")] === "amount") {
      const raw = get("amount").replace(/[,$\s]/g, "");
      amount = parseFloat(raw);
    } else {
      const debitRaw = get("debit").replace(/[,$\s]/g, "");
      const creditRaw = get("credit").replace(/[,$\s]/g, "");
      const debit = parseFloat(debitRaw) || 0;
      const credit = parseFloat(creditRaw) || 0;
      amount = debit > 0 ? debit : -credit;
    }

    if (!dateStr) return { date: "", description, amount, currency, merchantName, valid: false, error: "Missing date" };
    if (!description) return { date: dateStr, description: "", amount, currency, merchantName, valid: false, error: "Missing description" };
    if (isNaN(amount)) return { date: dateStr, description, amount: 0, currency, merchantName, valid: false, error: "Invalid amount" };

    // Try to parse various date formats
    let date = new Date(dateStr);
    if (isNaN(date.getTime())) {
      // Try DD/MM/YYYY
      const parts = dateStr.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
      if (parts) date = new Date(`${parts[3]}-${parts[2].padStart(2, "0")}-${parts[1].padStart(2, "0")}`);
    }

    return {
      date: date.toISOString().split("T")[0],
      description,
      amount,
      currency,
      merchantName,
      valid: !isNaN(date.getTime()),
      error: isNaN(date.getTime()) ? `Unrecognized date: ${dateStr}` : undefined,
    };
  });
}

export function CsvImportView({ accounts: initialAccounts }: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("upload");
  const [accounts, setAccounts] = useState(initialAccounts);
  const [selectedAccountId, setSelectedAccountId] = useState(initialAccounts[0]?.id ?? "");
  const [showNewAccount, setShowNewAccount] = useState(initialAccounts.length === 0);
  const [newAccount, setNewAccount] = useState({ name: "", institution: "", type: "CHEQUING", currency: "CAD" });
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [defaultCurrency, setDefaultCurrency] = useState("CAD");
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ inserted: number; skipped: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const { headers: h, rows: r } = parseCSV(text);
      if (!h.length) { setError("Could not parse CSV — make sure the file has a header row."); return; }
      setHeaders(h);
      setRawRows(r);
      setMapping(autoDetectMapping(h));
      setError(null);
      setStep("map");
    };
    reader.readAsText(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  async function createAccount() {
    if (!newAccount.name || !newAccount.institution) return;
    const res = await fetch("/api/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newAccount),
    });
    const account = await res.json();
    setAccounts((prev) => [...prev, account]);
    setSelectedAccountId(account.id);
    setShowNewAccount(false);
    setDefaultCurrency(newAccount.currency);
  }

  function goToPreview() {
    const account = accounts.find((a) => a.id === selectedAccountId);
    const rows = applyMapping(rawRows, headers, mapping, account?.currency ?? defaultCurrency);
    setParsedRows(rows);
    setStep("preview");
  }

  async function handleImport() {
    setImporting(true);
    setError(null);
    const validRows = parsedRows.filter((r) => r.valid);
    try {
      const res = await fetch("/api/transactions/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId: selectedAccountId, rows: validRows }),
      });
      const data = await res.json();
      setResult(data);
      setStep("done");
    } catch {
      setError("Import failed. Please try again.");
    } finally {
      setImporting(false);
    }
  }

  const validCount = parsedRows.filter((r) => r.valid).length;
  const invalidCount = parsedRows.length - validCount;

  if (step === "done" && result) {
    return (
      <Card className="p-6 text-center space-y-4">
        <CheckCircle size={48} className="text-[#00c8a0] mx-auto" />
        <div>
          <p className="text-xl font-bold">{result.inserted} transactions imported</p>
          {result.skipped > 0 && (
            <p className="text-sm text-muted-foreground mt-1">{result.skipped} skipped (duplicates or invalid)</p>
          )}
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => { setStep("upload"); setResult(null); }}>
            Import more
          </Button>
          <Button className="flex-1 bg-[#00c8a0] hover:bg-[#00b090] text-black font-semibold" onClick={() => router.push("/transactions")}>
            View transactions
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Step indicator */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {(["upload", "map", "preview"] as Step[]).map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <span className={`font-medium capitalize ${step === s ? "text-[#00c8a0]" : step === "done" || (step === "preview" && s !== "preview") || (step === "map" && s === "upload") ? "text-foreground" : ""}`}>
              {i + 1}. {s}
            </span>
            {i < 2 && <ChevronRight size={12} />}
          </div>
        ))}
      </div>

      {/* Step 1: Upload */}
      {step === "upload" && (
        <div className="space-y-4">
          {/* Account selector */}
          <div className="space-y-3">
            <Label>Which account is this CSV from?</Label>
            {accounts.length > 0 && !showNewAccount && (
              <Select value={selectedAccountId} onValueChange={(v) => v && setSelectedAccountId(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select account" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name} — {a.institution} ({a.currency})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <button
              className="flex items-center gap-1.5 text-sm text-[#00c8a0] font-medium"
              onClick={() => setShowNewAccount(!showNewAccount)}
            >
              <Plus size={14} />
              {showNewAccount ? "Cancel" : "Add new account"}
            </button>
            {showNewAccount && (
              <Card className="p-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Account name</Label>
                    <Input placeholder="e.g. ICICI Savings" value={newAccount.name} onChange={(e) => setNewAccount((p) => ({ ...p, name: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Institution</Label>
                    <Input placeholder="e.g. ICICI Bank" value={newAccount.institution} onChange={(e) => setNewAccount((p) => ({ ...p, institution: e.target.value }))} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Type</Label>
                    <Select value={newAccount.type} onValueChange={(v) => v && setNewAccount((p) => ({ ...p, type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {ACCOUNT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Currency</Label>
                    <Select value={newAccount.currency} onValueChange={(v) => v && setNewAccount((p) => ({ ...p, currency: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button size="sm" className="bg-[#00c8a0] hover:bg-[#00b090] text-black font-semibold w-full" onClick={createAccount}>
                  Create account
                </Button>
              </Card>
            )}
          </div>

          {/* Drop zone */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            className="border-2 border-dashed border-border rounded-2xl p-10 text-center cursor-pointer hover:border-[#00c8a0] transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={32} className="mx-auto text-muted-foreground mb-3" />
            <p className="font-medium text-sm">Drop your CSV here, or tap to browse</p>
            <p className="text-xs text-muted-foreground mt-1">Scotiabank, Wealthsimple, ICICI, Wise, Amex — any bank CSV</p>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      )}

      {/* Step 2: Column mapping */}
      {step === "map" && (
        <div className="space-y-4">
          <div className="space-y-1">
            <p className="text-sm font-medium">Map CSV columns to transaction fields</p>
            <p className="text-xs text-muted-foreground">We auto-detected some mappings — verify and adjust.</p>
          </div>

          <div className="space-y-2">
            {headers.map((header, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{header}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    e.g. {rawRows[0]?.[i] ?? "—"}
                  </p>
                </div>
                <div className="w-48 shrink-0">
                  <Select
                    value={mapping[i] ?? "ignore"}
                    onValueChange={(v) => v && setMapping((prev) => ({ ...prev, [i]: v }))}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FIELD_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value} className="text-xs">
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Default currency (if CSV has no currency column)</Label>
            <Select value={defaultCurrency} onValueChange={(v) => v && setDefaultCurrency(v)}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setStep("upload")}>Back</Button>
            <Button
              className="flex-1 bg-[#00c8a0] hover:bg-[#00b090] text-black font-semibold"
              onClick={goToPreview}
              disabled={!Object.values(mapping).includes("date") || !Object.values(mapping).includes("description")}
            >
              Preview
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Preview */}
      {step === "preview" && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Badge className="bg-[#00c8a0]/20 text-[#00c8a0] border-0">{validCount} valid</Badge>
            {invalidCount > 0 && (
              <Badge variant="destructive" className="bg-destructive/20 border-0">{invalidCount} will be skipped</Badge>
            )}
          </div>

          <div className="space-y-2 max-h-[50vh] overflow-y-auto">
            {parsedRows.map((row, i) => (
              <Card
                key={i}
                className={`px-4 py-3 ${!row.valid ? "opacity-50 border-destructive/30" : ""}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {!row.valid && <AlertCircle size={14} className="text-destructive shrink-0" />}
                      <p className="text-sm font-medium truncate">{row.description || "—"}</p>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-xs text-muted-foreground">{row.date || "invalid date"}</p>
                      {row.error && <p className="text-xs text-destructive">{row.error}</p>}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-sm font-semibold ${row.amount < 0 ? "text-[#00c8a0]" : ""}`}>
                      {row.currency} {Math.abs(row.amount).toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">{row.amount >= 0 ? "expense" : "income"}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setStep("map")}>Back</Button>
            <Button
              className="flex-1 bg-[#00c8a0] hover:bg-[#00b090] text-black font-semibold"
              onClick={handleImport}
              disabled={importing || validCount === 0}
            >
              {importing ? "Importing…" : `Import ${validCount} transactions`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
