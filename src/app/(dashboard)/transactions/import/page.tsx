import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { CsvImportView } from "@/components/csv-import-view";

export default async function ImportPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const accounts = await prisma.account.findMany({
    where: { userId: user!.id, isActive: true },
    select: { id: true, name: true, institution: true, currency: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="px-4 pt-12 pb-4 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Import CSV</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Import transactions from Scotiabank, Wealthsimple, ICICI, Wise, or any bank CSV export.
        </p>
      </div>
      <CsvImportView accounts={JSON.parse(JSON.stringify(accounts))} />
    </div>
  );
}
