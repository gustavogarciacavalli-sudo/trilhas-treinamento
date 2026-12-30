"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, ShieldCheck, User } from "lucide-react";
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
  { href: "/dashboard", label: "Minhas Trilhas" },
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
    <header className="sticky top-0 z-40 border-b border-border bg-background/82 backdrop-blur-xl">
      <div className="mx-auto flex h-[68px] w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <BrandLogo href="/dashboard" />

        <nav
          className="hidden h-full items-center gap-7 md:flex"
          aria-label="Principal"
        >
          {visibleLinks.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative inline-flex h-full items-center text-[13.5px] font-medium transition-colors",
                  active
                    ? "text-accent-foreground after:absolute after:bottom-0 after:left-[12%] after:h-[2px] after:w-[76%] after:rounded-full after:bg-accent-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {userRole === "admin" && (
            <span className="tag-cosmic hidden sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </span>
          )}

          <ThemeToggle />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-2 rounded-[10px] px-3.5"
              >
                <User className="h-4 w-4 text-accent-foreground" />
                <span className="max-w-[115px] truncate text-xs font-semibold sm:max-w-[175px]">
                  {userName}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel className="space-y-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {userName}
                </p>
                <p className="truncate text-xs font-normal text-muted-foreground">
                  {userEmail}
                </p>
                <Badge
                  variant={userRole === "admin" ? "accent" : "secondary"}
                  className="mt-1.5"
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
