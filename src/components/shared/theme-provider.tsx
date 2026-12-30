"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { Toaster } from "sonner";
import { siteTheme } from "@/config/theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme={siteTheme.defaultMode}
      enableSystem
      disableTransitionOnChange
    >
      {children}
      <Toaster richColors position="top-center" closeButton />
    </NextThemesProvider>
  );
}
