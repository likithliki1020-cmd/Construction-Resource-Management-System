"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Package, ArrowLeftRight, ShoppingCart,
  FolderKanban, Truck, FileText, Bell, BarChart3, Users,
  Settings, HardHat, ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getNavItems } from "@/lib/permissions";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useAlerts } from "@/hooks/useAlerts";
import { Role } from "@/types";
import { Badge } from "@/components/ui/badge";

const ICONS: Record<string, React.ElementType> = {
  LayoutDashboard, Package, ArrowLeftRight, ShoppingCart,
  FolderKanban, Truck, FileText, Bell, BarChart3, Users, Settings,
};

export function Sidebar() {
  const pathname = usePathname();
  const { user, role } = useCurrentUser();
  const { unreadCount } = useAlerts();

  if (!role) return null;

  const navItems = getNavItems(role as Role);

  return (
    <aside className="flex h-screen w-60 flex-col border-r border-border bg-background">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
          <HardHat className="h-4.5 w-4.5 text-primary-foreground" />
        </div>
        <div>
          <p className="text-sm font-semibold tracking-tight">ConStruck</p>
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest">Material OS</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {navItems.map((item) => {
          const Icon = ICONS[item.icon];
          const isActive = item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);
          const showBadge = item.href === "/alerts" && unreadCount > 0;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {Icon && (
                <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
              )}
              <span className="flex-1 truncate">{item.label}</span>
              {showBadge && (
                <Badge variant="destructive" className="h-5 min-w-5 px-1 text-[10px]">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Badge>
              )}
              {isActive && <ChevronRight className="h-3 w-3 text-primary" />}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className="border-t border-border px-3 py-3">
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-foreground">{user?.name}</p>
            <p className="truncate text-[10px] text-muted-foreground capitalize">{role?.replace("_", " ")}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
