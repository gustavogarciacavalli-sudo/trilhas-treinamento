/**
 * ARQUIVO ÚNICO DE TEMA E IDENTIDADE VISUAL
 * ----------------------------------------------------------------------------
 * Para reutilizar os componentes e layout em um segundo site, basta editar
 * exclusivamente este arquivo (nome da marca, textos, logo e paleta claro/escuro).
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
  input: string;
  ring: string;
}

export interface SiteThemeConfig {
  brand: {
    name: string;
    shortName: string;
    badge: string;
    tagline: string;
    description: string;
    footerNote: string;
    copyrightYear: number;
  };
  logo: {
    /** Se preenchido (ex.: "/logo.svg"), renderiza imagem em vez do monograma vetorial */
    imageUrl?: string;
    imageAlt: string;
    /** Caminho SVG interno (viewBox 0 0 24 24) para o símbolo da marca */
    svgPaths: string[];
  };
  radius: string;
  colors: {
    light: ThemePalette;
    dark: ThemePalette;
  };
}

export const siteTheme: SiteThemeConfig = {
  brand: {
    name: "TrilhaPro Academy",
    shortName: "TrilhaPro",
    badge: "Treinamento Oficial",
    tagline: "Domine cada etapa do seu equipamento com trilhas práticas em vídeo",
    description:
      "Plataforma oficial de capacitação técnica em vídeo liberada conforme os kits adquiridos.",
    footerNote: "Todos os direitos reservados. Acesso protegido por kit.",
    copyrightYear: 2026,
  },
  logo: {
    imageUrl: undefined,
    imageAlt: "Logo TrilhaPro Academy",
    // Ícone vetorial geométrico limpo (camadas + play técnico)
    svgPaths: [
      "M12 2L3 7l9 5 9-5-9-5z",
      "M3 12l9 5 9-5",
      "M3 17l9 5 9-5",
    ],
  },
  radius: "0.75rem",
  colors: {
    light: {
      background: "#f8fafc",
      foreground: "#0f172a",
      card: "#ffffff",
      cardForeground: "#0f172a",
      popover: "#ffffff",
      popoverForeground: "#0f172a",
      primary: "#0284c7",
      primaryForeground: "#f8fafc",
      secondary: "#f1f5f9",
      secondaryForeground: "#0f172a",
      muted: "#f1f5f9",
      mutedForeground: "#64748b",
      accent: "#e0f2fe",
      accentForeground: "#0369a1",
      destructive: "#dc2626",
      destructiveForeground: "#fef2f2",
      success: "#059669",
      successForeground: "#ecfdf5",
      warning: "#d97706",
      warningForeground: "#fffbeb",
      border: "#e2e8f0",
      input: "#e2e8f0",
      ring: "#0284c7",
    },
    dark: {
      background: "#090d16",
      foreground: "#f1f5f9",
      card: "#111827",
      cardForeground: "#f1f5f9",
      popover: "#111827",
      popoverForeground: "#f1f5f9",
      primary: "#38bdf8",
      primaryForeground: "#082f49",
      secondary: "#1e293b",
      secondaryForeground: "#f1f5f9",
      muted: "#1e293b",
      mutedForeground: "#94a3b8",
      accent: "#0c4a6e",
      accentForeground: "#e0f2fe",
      destructive: "#ef4444",
      destructiveForeground: "#fef2f2",
      success: "#10b981",
      successForeground: "#022c22",
      warning: "#f59e0b",
      warningForeground: "#451a03",
      border: "#1e293b",
      input: "#1e293b",
      ring: "#38bdf8",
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
