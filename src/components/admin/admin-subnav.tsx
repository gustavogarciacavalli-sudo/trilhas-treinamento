"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  KeyRound,
  LayoutDashboard,
  Package,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ADMIN_TABS = [
  { href: "/admin", label: "Visão geral", icon: LayoutDashboard, exact: true },
  { href: "/admin/kits", label: "Kits", icon: Package, exact: false },
  { href: "/admin/trilhas", label: "Trilhas e Aulas", icon: BookOpen, exact: false },
  { href: "/admin/codigos", label: "Códigos", icon: KeyRound, exact: false },
  { href: "/admin/usuarios", label: "Usuários", icon: Users, exact: false },
  { href: "/admin/relatorios", label: "Relatórios", icon: BarChart3, exact: false },
];

export function AdminSubnav() {
  const pathname = usePathname();

  return (
    <div className="overflow-x-auto pb-1">
      <nav
        aria-label="Menu administrativo"
        className="inline-flex min-w-full sm:min-w-0 items-center gap-1.5 rounded-2xl border border-border bg-card/70 p-1.5 backdrop-blur-md"
      >
        {ADMIN_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.exact
            ? pathname === tab.href
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-all sm:text-sm",
                active
                  ? "btn-cosmic text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary/75 hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
