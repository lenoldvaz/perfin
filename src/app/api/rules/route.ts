import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rules = await prisma.rule.findMany({
    where: { userId: user.id },
    include: { category: true },
    orderBy: { priority: "asc" },
  });
  return NextResponse.json(rules);
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { name, conditions, categoryId, tagIds, autoApply, priority } = await request.json();

  const rule = await prisma.rule.create({
    data: {
      userId: user.id,
      name,
      conditions,
      categoryId: categoryId ?? null,
      tagIds: tagIds ?? [],
      autoApply: autoApply ?? true,
      priority: priority ?? 0,
    },
    include: { category: true },
  });
  return NextResponse.json(rule);
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await request.json();
  await prisma.rule.delete({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
