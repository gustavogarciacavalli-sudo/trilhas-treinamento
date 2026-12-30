"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  Compass,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { signOutAction } from "@/actions/auth";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ScrollProgressBar } from "@/components/shared/motion-primitives";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database";

interface AppSidebarShellProps {
  userName: string;
  userEmail: string;
  userRole: UserRole;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Início", icon: Home, adminOnly: false },
  { href: "/trilhas", label: "Minhas trilhas", icon: Compass, adminOnly: false },
  { href: "/buscar", label: "Buscar", icon: Search, adminOnly: false },
  { href: "/certificados", label: "Certificados", icon: Award, adminOnly: false },
  { href: "/ajuda", label: "Ajuda", icon: HelpCircle, adminOnly: false },
  { href: "/conta", label: "Conta", icon: User, adminOnly: false },
  { href: "/admin", label: "Admin", icon: ShieldCheck, adminOnly: true },
];

const MOBILE_BOTTOM_ITEMS = [
  { href: "/dashboard", label: "Início", icon: Home },
  { href: "/trilhas", label: "Trilhas", icon: Compass },
  { href: "/buscar", label: "Buscar", icon: Search },
  { href: "/ajuda", label: "Ajuda", icon: HelpCircle },
  { href: "/conta", label: "Conta", icon: User },
];

export function AppSidebarShell({
  userName,
  userEmail,
  userRole,
  children,
}: AppSidebarShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    function handleGlobalSearchShortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (pathname === "/buscar") return;
        e.preventDefault();
        router.push("/buscar");
      }
    }
    window.addEventListener("keydown", handleGlobalSearchShortcut);
    return () => window.removeEventListener("keydown", handleGlobalSearchShortcut);
  }, [pathname, router]);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem("vendpago_sidebar_collapsed");
      if (saved === "1") setCollapsed(true);
    } catch {
      // ignora em contextos sem localStorage
    }
  }, []);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("vendpago_sidebar_collapsed", next ? "1" : "0");
      } catch {
        // ignora
      }
      return next;
    });
  }

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || userRole === "admin"
  );

  function isItemActive(href: string) {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function renderNavLinks(isCompact: boolean) {
    return (
      <nav className="flex-1 space-y-1.5 px-3 py-4" aria-label="Navegação principal">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCompact ? item.label : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isCompact && "justify-center px-0",
                active
                  ? "text-accent-foreground"
                  : "text-muted-foreground hover:bg-secondary/75 hover:text-foreground"
              )}
            >
              {active && (
                <motion.span
                  layoutId={isCompact ? "sidebar-active-compact" : "sidebar-active-pill"}
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-xl border border-primary/35 bg-primary/14 shadow-[0_0_20px_-8px_var(--primary-glow)]"
                />
              )}
              <Icon
                className={cn(
                  "h-[18px] w-[18px] shrink-0 transition-colors",
                  active
                    ? "text-primary"
                    : "text-muted-foreground group-hover:text-foreground"
                )}
              />
              {!isCompact && (
                <span className="flex flex-1 items-center justify-between gap-2 truncate">
                  <span className="truncate">{item.label}</span>
                  {item.href === "/buscar" && (
                    <kbd className="hidden rounded border border-border/80 bg-secondary/60 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground lg:inline-block">
                      Ctrl K
                    </kbd>
                  )}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    );
  }

  function renderFooter(isCompact: boolean) {
    return (
      <div className="border-t border-border p-3">
        {!isCompact && (
          <div className="mb-3 rounded-xl border border-border bg-secondary/40 px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-foreground">
              {userName}
            </p>
            <p className="truncate text-xs text-muted-foreground">{userEmail}</p>
          </div>
        )}

        <div
          className={cn(
            "flex items-center gap-2",
            isCompact ? "flex-col" : "justify-between"
          )}
        >
          <ThemeToggle />

          <Button
            variant="ghost"
            size={isCompact ? "icon" : "sm"}
            onClick={() => void signOutAction()}
            title="Sair da conta"
            className={cn(
              "text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
              !isCompact && "flex-1 justify-start gap-2 px-3"
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCompact && <span>Sair</span>}
          </Button>
        </div>

        {!isCompact && (
          <div className="mt-2.5 text-center">
            <Link
              href="/privacidade"
              className="text-[11px] text-muted-foreground transition-colors hover:text-accent-foreground hover:underline"
            >
              Política de privacidade (LGPD)
            </Link>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh w-full">
      <ScrollProgressBar />
      {/* Barra lateral Desktop (recolhível) */}
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-card/75 backdrop-blur-xl transition-[width] duration-200 md:flex",
          collapsed ? "w-[76px]" : "w-64"
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b border-border px-3",
            collapsed ? "justify-center" : "justify-between px-4"
          )}
        >
          <BrandLogo href="/dashboard" compact={collapsed} />
          {!collapsed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleCollapsed}
              aria-label="Recolher menu lateral"
              title="Recolher menu"
              className="h-8 w-8 shrink-0 text-muted-foreground"
            >
              <PanelLeftClose className="h-4 w-4" />
            </Button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center pt-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleCollapsed}
              aria-label="Expandir menu lateral"
              title="Expandir menu"
              className="h-8 w-8 text-muted-foreground"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </Button>
          </div>
        )}

        {renderNavLinks(collapsed)}
        {renderFooter(collapsed)}
      </aside>

      {/* Área principal + Header mobile + Menu inferior mobile */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-15 items-center justify-between border-b border-border bg-background/85 px-4 backdrop-blur-xl md:hidden">
          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menu"
              className="h-9 w-9"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <BrandLogo href="/dashboard" />
          </div>
          <div className="flex items-center gap-1.5">
            <Button asChild variant="ghost" size="icon" aria-label="Buscar aula">
              <Link href="/buscar">
                <Search className="h-4 w-4" />
              </Link>
            </Button>
            <ThemeToggle />
          </div>
        </header>

        <main
          id="conteudo-principal"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 focus:outline-none sm:px-6 md:pb-8 lg:px-8 lg:py-8"
        >
          {children}
        </main>

        {/* Menu inferior fixo no Mobile (ideal para técnicos em campo) */}
        <nav
          aria-label="Navegação inferior móvel"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
        >
          <div className="grid h-16 grid-cols-5 items-center px-1">
            {MOBILE_BOTTOM_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors",
                    active
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="mobile-active-dot"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute top-0 h-[2.5px] w-7 rounded-full bg-primary shadow-[0_0_10px_var(--primary-glow)]"
                    />
                  )}
                  <Icon className={cn("h-5 w-5", active && "drop-shadow-[0_0_8px_var(--primary-glow)]")} />
                  <span className="leading-none">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Menu deslizante Mobile (Drawer completo com Certificados, Admin e Sair) */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs md:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-border bg-card shadow-2xl md:hidden"
            >
              <div className="flex h-16 items-center justify-between border-b border-border px-4">
                <BrandLogo href="/dashboard" />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Fechar menu"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {renderNavLinks(false)}
              {renderFooter(false)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
