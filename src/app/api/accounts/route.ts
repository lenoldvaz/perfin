import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { AccountType, AccountSource } from "@prisma/client";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { name, institution, type, currency } = await request.json();

  const account = await prisma.account.create({
    data: {
      userId: user.id,
      name,
      institution,
      type: (type as AccountType) ?? "CHEQUING",
      source: AccountSource.MANUAL,
      currency: currency ?? "CAD",
      isActive: true,
    },
  });

  return NextResponse.json(account);
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const accounts = await prisma.account.findMany({
    where: { userId: user.id, isActive: true },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(accounts);
}
