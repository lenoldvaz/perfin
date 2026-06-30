import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { matchesRule } from "@/lib/rule-engine";

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [rules, transactions] = await Promise.all([
    prisma.rule.findMany({
      where: { userId: user.id, isActive: true },
      orderBy: { priority: "asc" },
    }),
    prisma.transaction.findMany({
      where: {
        account: { userId: user.id },
        splits: { none: {} }, // uncategorized only
      },
      select: {
        id: true, merchantName: true, description: true,
        amount: true, currency: true, accountId: true,
      },
    }),
  ]);

  let applied = 0;

  for (const tx of transactions) {
    for (const rule of rules) {
      const conditions = rule.conditions as unknown as { logic: "AND" | "OR"; items: Parameters<typeof matchesRule>[0]["conditions"]["items"] };
      const txNorm = { ...tx, amount: Number(tx.amount) };
      if (!matchesRule({ ...rule, conditions }, txNorm)) continue;

      // Apply category as a split (replace any existing auto-split)
      if (rule.categoryId) {
        const existingSplit = await prisma.transactionSplit.findFirst({
          where: { transactionId: tx.id },
        });
        if (existingSplit) {
          await prisma.transactionSplit.update({
            where: { id: existingSplit.id },
            data: { categoryId: rule.categoryId },
          });
        } else {
          await prisma.transactionSplit.create({
            data: {
              transactionId: tx.id,
              categoryId: rule.categoryId,
              amount: tx.amount,
            },
          });
        }
      }

      // Apply tags
      if (rule.tagIds?.length) {
        for (const tagId of rule.tagIds) {
          await prisma.transactionTag.upsert({
            where: { transactionId_tagId: { transactionId: tx.id, tagId } },
            update: {},
            create: { transactionId: tx.id, tagId },
          });
        }
      }

      applied++;
      break; // first matching rule wins
    }
  }

  return NextResponse.json({ applied, total: transactions.length });
}
