"use client";

import * as React from "react";

export type FontScale = "normal" | "lg" | "xl";

export interface AccessibilityState {
  fontScale: FontScale;
  highContrast: boolean;
  reduceMotion: boolean;
  dyslexiaSpacing: boolean;
  enhancedFocus: boolean;
}

const DEFAULT_STATE: AccessibilityState = {
  fontScale: "normal",
  highContrast: false,
  reduceMotion: false,
  dyslexiaSpacing: false,
  enhancedFocus: false,
};

const STORAGE_KEY = "vendpago_a11y_prefs";

interface AccessibilityContextValue {
  prefs: AccessibilityState;
  setFontScale: (scale: FontScale) => void;
  togglePref: (key: Exclude<keyof AccessibilityState, "fontScale">) => void;
  resetPrefs: () => void;
  activeCount: number;
}

const AccessibilityContext = React.createContext<AccessibilityContextValue | null>(
  null
);

function applyClasses(prefs: AccessibilityState) {
  const root = document.documentElement;
  root.classList.remove("a11y-font-lg", "a11y-font-xl");
  if (prefs.fontScale === "lg") root.classList.add("a11y-font-lg");
  if (prefs.fontScale === "xl") root.classList.add("a11y-font-xl");

  root.classList.toggle("a11y-high-contrast", prefs.highContrast);
  root.classList.toggle("a11y-reduce-motion", prefs.reduceMotion);
  root.classList.toggle("a11y-dyslexia", prefs.dyslexiaSpacing);
  root.classList.toggle("a11y-enhanced-focus", prefs.enhancedFocus);
}

export function AccessibilityProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [prefs, setPrefs] = React.useState<AccessibilityState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AccessibilityState>;
        const merged: AccessibilityState = {
          fontScale:
            parsed.fontScale === "lg" || parsed.fontScale === "xl"
              ? parsed.fontScale
              : "normal",
          highContrast: Boolean(parsed.highContrast),
          reduceMotion: Boolean(parsed.reduceMotion),
          dyslexiaSpacing: Boolean(parsed.dyslexiaSpacing),
          enhancedFocus: Boolean(parsed.enhancedFocus),
        };
        setPrefs(merged);
        applyClasses(merged);
      } else {
        const sysReduce = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;
        if (sysReduce) {
          const next = { ...DEFAULT_STATE, reduceMotion: true };
          setPrefs(next);
          applyClasses(next);
        }
      }
    } catch {
      // ignora em contextos sem localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  React.useEffect(() => {
    if (!hydrated) return;
    applyClasses(prefs);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignora
    }
  }, [prefs, hydrated]);

  const setFontScale = React.useCallback((fontScale: FontScale) => {
    setPrefs((prev) => ({ ...prev, fontScale }));
  }, []);

  const togglePref = React.useCallback(
    (key: Exclude<keyof AccessibilityState, "fontScale">) => {
      setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
    },
    []
  );

  const resetPrefs = React.useCallback(() => {
    setPrefs(DEFAULT_STATE);
  }, []);

  const activeCount =
    (prefs.fontScale !== "normal" ? 1 : 0) +
    (prefs.highContrast ? 1 : 0) +
    (prefs.reduceMotion ? 1 : 0) +
    (prefs.dyslexiaSpacing ? 1 : 0) +
    (prefs.enhancedFocus ? 1 : 0);

  return (
    <AccessibilityContext.Provider
      value={{ prefs, setFontScale, togglePref, resetPrefs, activeCount }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = React.useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error("useAccessibility must be used inside AccessibilityProvider");
  }
  return ctx;
}
