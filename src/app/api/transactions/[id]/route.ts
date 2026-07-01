import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

const VALID_STATUSES = ["PENDING", "POSTED", "IGNORED"];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const { categoryId, isBusinessOverride, isTransferOverride, status } = body as {
    categoryId?: string;
    isBusinessOverride?: boolean | null;
    isTransferOverride?: boolean | null;
    status?: string;
  };

  const transaction = await prisma.transaction.findFirst({
    where: { id, account: { userId: user.id } },
  });
  if (!transaction) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  if (categoryId !== undefined) {
    await prisma.$transaction([
      prisma.transactionSplit.deleteMany({ where: { transactionId: id } }),
      prisma.transactionSplit.create({
        data: { transactionId: id, categoryId, amount: transaction.amount },
      }),
    ]);
  }

  if (isBusinessOverride !== undefined || isTransferOverride !== undefined || status !== undefined) {
    await prisma.transaction.update({
      where: { id },
      data: {
        ...(isBusinessOverride !== undefined ? { isBusinessOverride } : {}),
        ...(isTransferOverride !== undefined ? { isTransferOverride } : {}),
        ...(status !== undefined ? { status: status as "PENDING" | "POSTED" | "IGNORED" } : {}),
      },
    });
  }

  return NextResponse.json({ ok: true });
}
