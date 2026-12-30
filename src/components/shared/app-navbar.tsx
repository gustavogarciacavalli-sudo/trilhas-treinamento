"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LogOut, ShieldCheck, User } from "lucide-react";
import { signOutAction } from "@/actions/auth";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database";

export interface NavLinkItem {
  href: string;
  label: string;
  adminOnly?: boolean;
}

interface AppNavbarProps {
  userName: string;
  userEmail: string;
  userRole: UserRole;
  links?: NavLinkItem[];
}

const DEFAULT_LINKS: NavLinkItem[] = [
  { href: "/dashboard", label: "Painel" },
];

export function AppNavbar({
  userName,
  userEmail,
  userRole,
  links = DEFAULT_LINKS,
}: AppNavbarProps) {
  const pathname = usePathname();
  const visibleLinks = links.filter(
    (item) => !item.adminOnly || userRole === "admin"
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <BrandLogo href="/dashboard" showBadge />

          <nav className="hidden items-center gap-1 md:flex" aria-label="Principal">
            {visibleLinks.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  {item.href === "/dashboard" && (
                    <LayoutDashboard className="h-4 w-4" />
                  )}
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {userRole === "admin" && (
            <Badge variant="accent" className="hidden sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </Badge>
          )}

          <ThemeToggle />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-2 rounded-full px-3"
              >
                <User className="h-4 w-4 text-primary" />
                <span className="max-w-[120px] truncate text-xs font-medium sm:max-w-[180px]">
                  {userName}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel className="space-y-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {userName}
                </p>
                <p className="truncate text-xs font-normal text-muted-foreground">
                  {userEmail}
                </p>
                <Badge
                  variant={userRole === "admin" ? "accent" : "secondary"}
                  className="mt-1"
                >
                  {userRole === "admin" ? "Administrador" : "Aluno"}
                </Badge>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={(e) => {
                  e.preventDefault();
                  void signOutAction();
                }}
                className="text-destructive focus:text-destructive"
              >
                <LogOut className="h-4 w-4" />
                Sair da conta
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
