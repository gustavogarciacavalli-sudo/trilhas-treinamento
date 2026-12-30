import type { Metadata, Viewport } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import { buildThemeCss, siteTheme } from "@/config/theme";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { CosmicBackdrop } from "@/components/shared/cosmic-backdrop";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: `${siteTheme.brand.name} — ${siteTheme.brand.badge}`,
    template: `%s | ${siteTheme.brand.name}`,
  },
  description: siteTheme.brand.description,
  openGraph: {
    title: siteTheme.brand.name,
    description: siteTheme.brand.tagline,
    locale: "pt_BR",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <style
          id="site-theme-tokens"
          dangerouslySetInnerHTML={{ __html: buildThemeCss(siteTheme) }}
        />
      </head>
      <body
        className={`${inter.variable} ${geistMono.variable} relative min-h-dvh bg-background font-sans text-foreground antialiased`}
      >
        <ThemeProvider>
          <CosmicBackdrop />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
