"use client";

import * as React from "react";
import { siteTheme } from "@/config/theme";
import { useTheme } from "next-themes";

interface StarParticle {
  x: number;
  y: number;
  a: number;
  r: number;
}

/**
 * Fundo ambiente SaaS (nebulosa suave + partículas discretas estilo recorrente.cv)
 * Respeita automaticamente modo claro/escuro e prefers-reduced-motion.
 */
export function CosmicBackdrop() {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const { resolvedTheme } = useTheme();

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let particles: StarParticle[] = [];
    let rafId = 0;
    let lastDraw = 0;

    const isLight = resolvedTheme === "light";
    const starColor = isLight
      ? siteTheme.colors.light.starColor
      : siteTheme.colors.dark.starColor;

    function resize() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(130, Math.ceil((w * h) / 12000));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        a: Math.random() * Math.PI * 2,
        r: 0.45 + Math.pow(Math.random(), 2) * 1.25,
      }));
      draw(0);
    }

    function draw(ms: number) {
      if (!ctx) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const t = ms * 0.00022;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = starColor;
      ctx.shadowColor = starColor;
      ctx.shadowBlur = isLight ? 2 : 6;

      const baseAlpha = isLight ? 0.16 : 0.32;
      const pulseAlpha = isLight ? 0.08 : 0.2;

      for (const p of particles) {
        const u = p.x + 28 * Math.sin(t + p.a);
        const v = p.y + 34 * Math.cos(t * 0.8 + p.a * 3);
        ctx.globalAlpha = baseAlpha + pulseAlpha * Math.sin(p.a + t * 3);
        ctx.beginPath();
        ctx.arc(u, v, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    }

    function loop(ms: number) {
      if (ms - lastDraw > 36) {
        draw(ms);
        lastDraw = ms;
      }
      rafId = window.requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener("resize", resize);
    if (!reduceMotion) {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.removeEventListener("resize", resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [resolvedTheme]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Nebulosas radiais suaves no topo/lateral */}
      <div
        className="absolute inset-x-0 top-0 h-[88vh]"
        style={{
          background:
            "radial-gradient(ellipse 40% 56% at 76% 36%, var(--nebula-primary), transparent), radial-gradient(ellipse 46% 48% at 8% 12%, var(--nebula-secondary), transparent)",
        }}
      />
      <canvas
        ref={canvasRef}
        className="cosmic-backdrop-canvas h-full w-full opacity-90 [mask-image:linear-gradient(180deg,#000_0%,#000_48%,rgba(0,0,0,0.35)_80%,transparent_100%)]"
      />
    </div>
  );
}
