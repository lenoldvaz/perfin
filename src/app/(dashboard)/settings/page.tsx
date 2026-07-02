import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/logout-button";
import Link from "next/link";
import { ChevronRight, Tag, Layers, Sliders, CreditCard, EyeOff } from "lucide-react";
import { Card } from "@/components/ui/card";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const SETTINGS_LINKS = [
    { href: "/categories", label: "Categories", description: "Manage spending categories", icon: Layers },
    { href: "/rules", label: "Rules", description: "Auto-categorization rules", icon: Sliders },
    { href: "/accounts", label: "Accounts", description: "Connected accounts", icon: CreditCard },
    { href: "/tags", label: "Tags", description: "Label and organize transactions", icon: Tag },
    { href: "/transactions/ignored", label: "Ignored Transactions", description: "Transactions excluded from totals", icon: EyeOff },
  ];

  return (
    <div className="px-4 pt-12 space-y-6 pb-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">{user.user_metadata?.name ?? user.email}</p>
      </div>

      <div className="space-y-2">
        {SETTINGS_LINKS.map(({ href, label, description, icon: Icon }) => (
          <Link key={href} href={href}>
            <Card className="px-4 py-3.5 flex items-center gap-3 hover:bg-muted/40 transition-colors">
              <Icon size={18} className="text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{label}</p>
                <p className="text-xs text-muted-foreground">{description}</p>
              </div>
              <ChevronRight size={16} className="text-muted-foreground" />
            </Card>
          </Link>
        ))}
      </div>

      <LogoutButton />
    </div>
  );
}
