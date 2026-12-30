/**
 * ARQUIVO ÚNICO DE TEMA E IDENTIDADE VISUAL — VENDPAGO ACADEMY
 * ----------------------------------------------------------------------------
 * Estética SaaS dark-first (estilo recorrente.cv) nos tons oficiais de azul
 * Vendpago (#1CACE4 ciano ascendente + #16548A azul marinho institucional).
 * Para reutilizar em um segundo site, edite exclusivamente este arquivo.
 */

export interface ThemePalette {
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  popover: string;
  popoverForeground: string;
  primary: string;
  primaryForeground: string;
  primaryGradientFrom: string;
  primaryGradientTo: string;
  primaryGlow: string;
  textGradientFrom: string;
  textGradientVia: string;
  textGradientTo: string;
  cardGlow: string;
  nebulaPrimary: string;
  nebulaSecondary: string;
  starColor: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  destructiveForeground: string;
  success: string;
  successForeground: string;
  warning: string;
  warningForeground: string;
  border: string;
  borderHighlight: string;
  input: string;
  ring: string;
}

export interface SiteThemeConfig {
  defaultMode: "dark" | "light" | "system";
  brand: {
    name: string;
    wordmarkPrefix: string;
    wordmarkAccent: string;
    shortName: string;
    badge: string;
    heroTitleLine1: string;
    heroTitleHighlight: string;
    tagline: string;
    description: string;
    footerNote: string;
    copyrightYear: number;
  };
  logo: {
    /** Caminho do símbolo vetorial da marca */
    imageUrl?: string;
    imageAlt: string;
    /** Fallback SVG interno (viewBox 0 0 24 24) caso imageUrl não seja definido */
    svgPaths: string[];
  };
  radius: string;
  colors: {
    light: ThemePalette;
    dark: ThemePalette;
  };
}

export const siteTheme: SiteThemeConfig = {
  defaultMode: "dark",
  brand: {
    name: "Vendpago Academy",
    wordmarkPrefix: "Vendpago",
    wordmarkAccent: " Academy",
    shortName: "Vendpago",
    badge: "Vendpago Academy • Treinamento Oficial",
    heroTitleLine1: "Vendpago",
    heroTitleHighlight: "Academy.",
    tagline:
      "Capacitação prática em vídeo para instalar, operar e escalar com segurança — liberada conforme os kits adquiridos.",
    description:
      "Plataforma oficial de trilhas de treinamento em vídeo da Vendpago Academy com liberação cumulativa por kits.",
    footerNote: "Treinamento oficial protegido por Kit.",
    copyrightYear: 2026,
  },
  logo: {
    imageUrl: "/vendpago-mark.png",
    imageAlt: "Logo Vendpago Academy",
    svgPaths: [
      "M12 2L3 7l9 5 9-5-9-5z",
      "M3 12l9 5 9-5",
      "M3 17l9 5 9-5",
    ],
  },
  radius: "1.125rem",
  colors: {
    dark: {
      background: "#060b14",
      foreground: "#f5faff",
      card: "#0c1626",
      cardForeground: "#f5faff",
      popover: "#0e192b",
      popoverForeground: "#f5faff",
      primary: "#1cace4",
      primaryForeground: "#ffffff",
      primaryGradientFrom: "#1cace4",
      primaryGradientTo: "#16548a",
      primaryGlow: "rgba(28, 172, 228, 0.32)",
      textGradientFrom: "#9be7ff",
      textGradientVia: "#1cace4",
      textGradientTo: "#2673b8",
      cardGlow: "rgba(28, 172, 228, 0.18)",
      nebulaPrimary: "rgba(28, 172, 228, 0.18)",
      nebulaSecondary: "rgba(22, 84, 138, 0.22)",
      starColor: "#7dd8fa",
      secondary: "#122136",
      secondaryForeground: "#e6f4ff",
      muted: "#101d30",
      mutedForeground: "#9bb3cc",
      accent: "#112844",
      accentForeground: "#53c8f5",
      destructive: "#ef4444",
      destructiveForeground: "#fef2f2",
      success: "#10b981",
      successForeground: "#ecfdf5",
      warning: "#f59e0b",
      warningForeground: "#451a03",
      border: "rgba(148, 197, 238, 0.13)",
      borderHighlight: "rgba(28, 172, 228, 0.36)",
      input: "rgba(120, 175, 222, 0.24)",
      ring: "#1cace4",
    },
    light: {
      background: "#f5f9fd",
      foreground: "#0c1e33",
      card: "#ffffff",
      cardForeground: "#0c1e33",
      popover: "#ffffff",
      popoverForeground: "#0c1e33",
      primary: "#16548a",
      primaryForeground: "#ffffff",
      primaryGradientFrom: "#1cace4",
      primaryGradientTo: "#16548a",
      primaryGlow: "rgba(22, 84, 138, 0.22)",
      textGradientFrom: "#1cace4",
      textGradientVia: "#197bbd",
      textGradientTo: "#16548a",
      cardGlow: "rgba(28, 172, 228, 0.12)",
      nebulaPrimary: "rgba(28, 172, 228, 0.13)",
      nebulaSecondary: "rgba(22, 84, 138, 0.08)",
      starColor: "#1cace4",
      secondary: "#e9f3fb",
      secondaryForeground: "#102a45",
      muted: "#edf4fa",
      mutedForeground: "#496580",
      accent: "#e1f3fc",
      accentForeground: "#16548a",
      destructive: "#dc2626",
      destructiveForeground: "#fef2f2",
      success: "#059669",
      successForeground: "#ecfdf5",
      warning: "#d97706",
      warningForeground: "#fffbeb",
      border: "rgba(22, 84, 138, 0.14)",
      borderHighlight: "rgba(28, 172, 228, 0.38)",
      input: "rgba(22, 84, 138, 0.18)",
      ring: "#1cace4",
    },
  },
};

function paletteToCssVars(palette: ThemePalette, radius: string): string {
  return [
    `--background: ${palette.background};`,
    `--foreground: ${palette.foreground};`,
    `--card: ${palette.card};`,
    `--card-foreground: ${palette.cardForeground};`,
    `--popover: ${palette.popover};`,
    `--popover-foreground: ${palette.popoverForeground};`,
    `--primary: ${palette.primary};`,
    `--primary-foreground: ${palette.primaryForeground};`,
    `--primary-gradient-from: ${palette.primaryGradientFrom};`,
    `--primary-gradient-to: ${palette.primaryGradientTo};`,
    `--primary-glow: ${palette.primaryGlow};`,
    `--text-gradient-from: ${palette.textGradientFrom};`,
    `--text-gradient-via: ${palette.textGradientVia};`,
    `--text-gradient-to: ${palette.textGradientTo};`,
    `--card-glow: ${palette.cardGlow};`,
    `--nebula-primary: ${palette.nebulaPrimary};`,
    `--nebula-secondary: ${palette.nebulaSecondary};`,
    `--star-color: ${palette.starColor};`,
    `--secondary: ${palette.secondary};`,
    `--secondary-foreground: ${palette.secondaryForeground};`,
    `--muted: ${palette.muted};`,
    `--muted-foreground: ${palette.mutedForeground};`,
    `--accent: ${palette.accent};`,
    `--accent-foreground: ${palette.accentForeground};`,
    `--destructive: ${palette.destructive};`,
    `--destructive-foreground: ${palette.destructiveForeground};`,
    `--success: ${palette.success};`,
    `--success-foreground: ${palette.successForeground};`,
    `--warning: ${palette.warning};`,
    `--warning-foreground: ${palette.warningForeground};`,
    `--border: ${palette.border};`,
    `--border-highlight: ${palette.borderHighlight};`,
    `--input: ${palette.input};`,
    `--ring: ${palette.ring};`,
    `--radius: ${radius};`,
  ].join(" ");
}

export function buildThemeCss(theme: SiteThemeConfig = siteTheme): string {
  return `:root { ${paletteToCssVars(theme.colors.light, theme.radius)} } .dark { ${paletteToCssVars(
    theme.colors.dark,
    theme.radius
  )} }`;
}
