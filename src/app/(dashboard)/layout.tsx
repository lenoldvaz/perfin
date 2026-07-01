import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BottomNav } from "@/components/bottom-nav";
import { SidebarNav } from "@/components/sidebar-nav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const userName = user.user_metadata?.name ?? user.email ?? "You";

  return (
    <div className="md:flex md:min-h-screen">
      <SidebarNav userName={userName} userEmail={user.email ?? ""} />
      <div className="flex flex-col min-h-screen md:min-h-0 max-w-lg md:max-w-none mx-auto md:mx-0 w-full">
        <main className="flex-1 pb-24 md:pb-4">{children}</main>
        <BottomNav />
      </div>
    </div>
  );
}
