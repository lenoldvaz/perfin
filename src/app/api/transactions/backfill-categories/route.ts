import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

/**
 * One-time backfill: link existing transactions to a Category using their
 * already-stored rawCategory (Plaid's personal_finance_category.primary).
 * Only the primary-level match is possible here since detailed wasn't
 * captured before this feature — new syncs link at the detailed level.
 */
export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const transactions = await prisma.transaction.findMany({
    where: {
      account: { userId: user.id },
      rawCategory: { not: null },
      splits: { none: {} },
    },
    select: { id: true, amount: true, rawCategory: true },
  });

  const categories = await prisma.category.findMany({
    where: { plaidPrimary: { not: null }, plaidDetailed: null },
    select: { id: true, plaidPrimary: true },
  });
  const byPrimary = new Map(categories.map((c) => [c.plaidPrimary, c.id]));

  let linked = 0;
  for (const tx of transactions) {
    const categoryId = tx.rawCategory ? byPrimary.get(tx.rawCategory) : undefined;
    if (!categoryId) continue;
    await prisma.transactionSplit.create({
      data: { transactionId: tx.id, categoryId, amount: tx.amount },
    });
    linked++;
  }

  return NextResponse.json({ scanned: transactions.length, linked });
}
