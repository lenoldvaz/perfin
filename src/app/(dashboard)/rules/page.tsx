import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { RulesView } from "@/components/rules-view";

export default async function RulesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [rules, categories, tags] = await Promise.all([
    prisma.rule.findMany({
      where: { userId: user!.id },
      include: { category: true },
      orderBy: { priority: "asc" },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.tag.findMany({ where: { userId: user!.id }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="px-4 pt-12 pb-4 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Rules</h1>
        <p className="text-muted-foreground text-sm mt-1">Auto-categorize transactions based on conditions.</p>
      </div>
      <RulesView
        rules={JSON.parse(JSON.stringify(rules))}
        categories={JSON.parse(JSON.stringify(categories))}
        tags={JSON.parse(JSON.stringify(tags))}
      />
    </div>
  );
}
