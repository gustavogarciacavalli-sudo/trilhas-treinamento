"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Accessibility,
  Contrast,
  Eye,
  RotateCcw,
  Sparkles,
  Type,
  X,
  ZapOff,
} from "lucide-react";
import {
  useAccessibility,
  type FontScale,
} from "@/components/shared/accessibility-provider";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const FONT_OPTIONS: { value: FontScale; label: string }[] = [
  { value: "normal", label: "Padrão" },
  { value: "lg", label: "Grande" },
  { value: "xl", label: "Extra" },
];

export function AccessibilityMenu() {
  const { prefs, setFontScale, togglePref, resetPrefs, activeCount } =
    useAccessibility();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && open) setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      {/* Botão flutuante discreto (elevado no mobile para não cobrir o menu inferior) */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="a11y-panel"
        aria-label="Abrir opções de acessibilidade"
        title="Acessibilidade"
        className={cn(
          "fixed bottom-20 right-4 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-primary/45 bg-card/95 text-primary shadow-lg backdrop-blur-md transition-transform hover:scale-105 cursor-pointer md:bottom-5 md:right-5",
          activeCount > 0 && "ring-2 ring-primary/50"
        )}
      >
        <Accessibility className="h-5 w-5" />
        {activeCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
            {activeCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id="a11y-panel"
            role="dialog"
            aria-label="Configurações de acessibilidade"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="fixed bottom-34 right-4 z-50 w-[310px] max-w-[calc(100vw-2rem)] origin-bottom-right rounded-2xl border border-border bg-card p-4 shadow-2xl md:bottom-18 md:right-5"
          >
          <div className="mb-3 flex items-center justify-between border-b border-border pb-2.5">
            <div className="flex items-center gap-2">
              <Accessibility className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">
                Acessibilidade
              </h2>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setOpen(false)}
              aria-label="Fechar painel de acessibilidade"
              className="h-7 w-7"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="space-y-3.5">
            {/* 1. Tamanho da fonte */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                <Type className="h-3.5 w-3.5 text-primary" />
                <span>Tamanho do texto</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-secondary/60 p-1">
                {FONT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={prefs.fontScale === opt.value}
                    onClick={() => setFontScale(opt.value)}
                    className={cn(
                      "rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      prefs.fontScale === opt.value
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Alto contraste */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <Contrast className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Alto contraste
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Bordas e textos mais nítidos
                  </p>
                </div>
              </div>
              <Switch
                checked={prefs.highContrast}
                onCheckedChange={() => togglePref("highContrast")}
                aria-label="Ativar alto contraste"
              />
            </div>

            {/* 3. Reduzir animações */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <ZapOff className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Reduzir animações
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Pausa efeitos e movimento
                  </p>
                </div>
              </div>
              <Switch
                checked={prefs.reduceMotion}
                onCheckedChange={() => togglePref("reduceMotion")}
                aria-label="Reduzir animações"
              />
            </div>

            {/* 4. Espaçamento para leitura / dislexia */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Leitura facilitada
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Espaçamento maior entre letras
                  </p>
                </div>
              </div>
              <Switch
                checked={prefs.dyslexiaSpacing}
                onCheckedChange={() => togglePref("dyslexiaSpacing")}
                aria-label="Ativar espaçamento para leitura facilitada"
              />
            </div>

            {/* 5. Destaque de foco por teclado */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <Eye className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Foco por teclado
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Realce forte ao navegar com Tab
                  </p>
                </div>
              </div>
              <Switch
                checked={prefs.enhancedFocus}
                onCheckedChange={() => togglePref("enhancedFocus")}
                aria-label="Ativar realce forte de foco por teclado"
              />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
            <span className="text-[11px] text-muted-foreground">
              Salvo automaticamente
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetPrefs}
              disabled={activeCount === 0}
              className="h-7 px-2 text-xs"
            >
              <RotateCcw className="h-3 w-3" />
              Restaurar
            </Button>
          </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
