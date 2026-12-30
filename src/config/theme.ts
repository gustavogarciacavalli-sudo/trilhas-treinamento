/**
 * ARQUIVO ÚNICO DE TEMA E IDENTIDADE VISUAL
 * ----------------------------------------------------------------------------
 * Inspirado em estética SaaS dark-first de alto contraste (estilo recorrente.cv).
 * Para reutilizar todo o sistema visual em um segundo site, edite apenas este arquivo.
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
    /** Se preenchido (ex.: "/logo.svg"), renderiza imagem em vez do símbolo vetorial */
    imageUrl?: string;
    imageAlt: string;
    /** Caminhos SVG internos (viewBox 0 0 24 24) */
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
    name: "trilha.pro",
    wordmarkPrefix: "trilha",
    wordmarkAccent: ".pro",
    shortName: "trilha.pro",
    badge: "Treinamento Oficial por Kit",
    heroTitleLine1: "Domínio",
    heroTitleHighlight: "Sob Medida.",
    tagline:
      "Uma conta para acessar suas trilhas em vídeo no computador e no celular, liberadas conforme os kits adquiridos.",
    description:
      "Plataforma oficial de capacitação técnica em vídeo com liberação cumulativa por kits.",
    footerNote: "Acesso autenticado e protegido por Kit via RLS.",
    copyrightYear: 2026,
  },
  logo: {
    imageUrl: undefined,
    imageAlt: "Logo trilha.pro",
    svgPaths: [
      "M12 2L3 7l9 5 9-5-9-5z",
      "M3 12l9 5 9-5",
      "M3 17l9 5 9-5",
    ],
  },
  radius: "1.125rem",
  colors: {
    dark: {
      background: "#090813",
      foreground: "#fcfbff",
      card: "#12101f",
      cardForeground: "#fcfbff",
      popover: "#141124",
      popoverForeground: "#fcfbff",
      primary: "#8b46ff",
      primaryForeground: "#ffffff",
      primaryGradientFrom: "#994eff",
      primaryGradientTo: "#631ef0",
      primaryGlow: "rgba(120, 42, 255, 0.34)",
      textGradientFrom: "#e8cbff",
      textGradientVia: "#b675ff",
      textGradientTo: "#7534ff",
      cardGlow: "rgba(151, 77, 255, 0.20)",
      nebulaPrimary: "rgba(116, 46, 255, 0.20)",
      nebulaSecondary: "rgba(113, 55, 239, 0.10)",
      starColor: "#ceb1ff",
      secondary: "#1b1730",
      secondaryForeground: "#f3efff",
      muted: "#18152b",
      mutedForeground: "#b3afc6",
      accent: "#231a3d",
      accentForeground: "#c69eff",
      destructive: "#ef4444",
      destructiveForeground: "#fef2f2",
      success: "#10b981",
      successForeground: "#ecfdf5",
      warning: "#f59e0b",
      warningForeground: "#451a03",
      border: "rgba(255, 255, 255, 0.09)",
      borderHighlight: "rgba(167, 119, 255, 0.32)",
      input: "rgba(168, 153, 206, 0.26)",
      ring: "#a26bff",
    },
    light: {
      background: "#faf9ff",
      foreground: "#151123",
      card: "#ffffff",
      cardForeground: "#151123",
      popover: "#ffffff",
      popoverForeground: "#151123",
      primary: "#742ddb",
      primaryForeground: "#ffffff",
      primaryGradientFrom: "#8c42ff",
      primaryGradientTo: "#5f1ae5",
      primaryGlow: "rgba(116, 45, 219, 0.24)",
      textGradientFrom: "#9448ff",
      textGradientVia: "#742ddb",
      textGradientTo: "#4e14b8",
      cardGlow: "rgba(148, 72, 255, 0.11)",
      nebulaPrimary: "rgba(132, 62, 255, 0.12)",
      nebulaSecondary: "rgba(116, 45, 219, 0.06)",
      starColor: "#8c52ff",
      secondary: "#f2effc",
      secondaryForeground: "#1e1633",
      muted: "#f3f0fa",
      mutedForeground: "#554966",
      accent: "#ede6ff",
      accentForeground: "#6b26d9",
      destructive: "#dc2626",
      destructiveForeground: "#fef2f2",
      success: "#059669",
      successForeground: "#ecfdf5",
      warning: "#d97706",
      warningForeground: "#fffbeb",
      border: "rgba(40, 18, 65, 0.12)",
      borderHighlight: "rgba(116, 45, 219, 0.30)",
      input: "rgba(40, 18, 65, 0.16)",
      ring: "#742ddb",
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
