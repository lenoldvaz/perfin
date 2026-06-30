import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

interface ImportRow {
  date: string;
  description: string;
  amount: number;
  currency: string;
  merchantName?: string;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { accountId, rows } = await request.json() as { accountId: string; rows: ImportRow[] };

  // Verify account belongs to user
  const account = await prisma.account.findFirst({
    where: { id: accountId, userId: user.id },
  });
  if (!account) return NextResponse.json({ error: "Account not found" }, { status: 404 });

  // Fetch today's FX rate for CAD conversion
  const fxRate = await prisma.fxRate.findFirst({
    where: { base: "CAD" },
    orderBy: { date: "desc" },
  });
  const rates = (fxRate?.rates as Record<string, number>) ?? {};

  let inserted = 0;
  let skipped = 0;

  for (const row of rows) {
    const date = new Date(row.date);
    if (isNaN(date.getTime())) { skipped++; continue; }

    const amount = row.amount;
    let cadEquivalent: number | null = null;

    if (row.currency === "CAD") {
      cadEquivalent = amount;
    } else if (rates[row.currency]) {
      // rates are relative to CAD base, so CAD = amount / rate
      cadEquivalent = amount / rates[row.currency];
    }

    // Skip exact duplicates (same account + date + amount + description)
    const existing = await prisma.transaction.findFirst({
      where: {
        accountId,
        date,
        amount: { equals: amount },
        description: row.description,
      },
    });
    if (existing) { skipped++; continue; }

    await prisma.transaction.create({
      data: {
        accountId,
        date,
        amount,
        currency: row.currency,
        cadEquivalent,
        description: row.description,
        merchantName: row.merchantName ?? null,
        status: "POSTED",
      },
    });
    inserted++;
  }

  return NextResponse.json({ inserted, skipped });
}
