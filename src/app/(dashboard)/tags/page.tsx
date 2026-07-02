import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { TagsView } from "@/components/tags-view";

export default async function TagsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const tags = await prisma.tag.findMany({
    where: { userId: user!.id },
    orderBy: { name: "asc" },
  });

  return (
    <div className="px-4 pt-12 pb-4 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tags</h1>
        <p className="text-muted-foreground text-sm mt-1">Label transactions to group and find them later.</p>
      </div>
      <TagsView tags={JSON.parse(JSON.stringify(tags))} />
    </div>
  );
}
