import { prisma } from "@/lib/prisma";
import { CategoriesView } from "@/components/categories-view";

export default async function CategoriesPage() {
  const categories = await prisma.category.findMany({
    orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
  });

  return (
    <div className="px-4 pt-12 pb-4 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Categories</h1>
        <p className="text-muted-foreground text-sm mt-1">Organize transactions into a 3-level hierarchy.</p>
      </div>
      <CategoriesView categories={JSON.parse(JSON.stringify(categories))} />
    </div>
  );
}
