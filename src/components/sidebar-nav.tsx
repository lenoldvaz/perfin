"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "@/lib/nav-items";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface Props {
  userName: string;
  userEmail: string;
}

export function SidebarNav({ userName, userEmail }: Props) {
  const pathname = usePathname();
  const initial = userName.charAt(0).toUpperCase();

  return (
    <aside className="hidden md:flex md:flex-col md:w-56 md:shrink-0 md:h-screen md:sticky md:top-0 border-r border-border px-3 py-6">
      <div className="px-2 mb-6">
        <p className="font-bold tracking-tight text-lg">Finance</p>
      </div>

      <nav className="flex-1 space-y-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors",
                active
                  ? "bg-[#00c8a0]/10 text-[#00c8a0]"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon size={18} strokeWidth={active ? 2.5 : 1.8} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center gap-2 px-2 pt-4 border-t border-border">
        <Avatar size="sm">
          <AvatarFallback>{initial}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="text-xs font-medium truncate">{userName}</p>
          <p className="text-[10px] text-muted-foreground truncate">{userEmail}</p>
        </div>
      </div>
    </aside>
  );
}
