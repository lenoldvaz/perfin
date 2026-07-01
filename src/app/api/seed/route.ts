import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PLAID_CATEGORY_TAXONOMY } from "@/lib/plaid-taxonomy";

export async function POST() {
  const existing = await prisma.category.count();
  if (existing > 0) return NextResponse.json({ message: "Already seeded", count: existing });

  for (const primary of PLAID_CATEGORY_TAXONOMY) {
    const parent = await prisma.category.create({
      data: { name: primary.name, color: primary.color, plaidPrimary: primary.plaidPrimary },
    });
    for (const child of primary.children) {
      await prisma.category.create({
        data: {
          name: child.name,
          parentId: parent.id,
          color: primary.color,
          plaidPrimary: primary.plaidPrimary,
          plaidDetailed: child.plaidDetailed,
        },
      });
    }
  }

  const count = await prisma.category.count();
  return NextResponse.json({ seeded: true, count });
}
