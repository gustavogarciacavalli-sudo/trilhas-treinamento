"use client";

import * as React from "react";
import { motion, useScroll, useSpring } from "framer-motion";

/**
 * 1. Barra fina de progresso de rolagem no topo da área interna.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className="fixed inset-x-0 top-0 z-50 h-[2.5px] bg-gradient-to-r from-[#16548a] via-[#1cace4] to-[#7dd8fa] shadow-[0_0_10px_var(--primary-glow)]"
    />
  );
}

/**
 * 2. Container de entrada escalonada (stagger) para grids e seções.
 */
export function MotionStagger({
  children,
  className,
  delayStart = 0.04,
  step = 0.06,
}: {
  children: React.ReactNode;
  className?: string;
  delayStart?: number;
  step?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            delayChildren: delayStart,
            staggerChildren: step,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function MotionStaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * 3. Contador numérico animado para cards de métricas (StatCard).
 */
export function AnimatedCounter({ value }: { value: string | number }) {
  const str = String(value);
  const match = str.match(/^(\d+)(.*)$/);
  const [display, setDisplay] = React.useState(value);

  React.useEffect(() => {
    if (!match) {
      setDisplay(value);
      return;
    }

    const reduce =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.classList.contains("a11y-reduce-motion");
    if (reduce) {
      setDisplay(value);
      return;
    }

    const target = Number(match[1]);
    const suffix = match[2] || "";
    const duration = 620;
    const start = performance.now();
    let raf = 0;

    function tick(now: number) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(target * eased);
      setDisplay(`${current}${suffix}`);
      if (progress < 1) {
        raf = window.requestAnimationFrame(tick);
      }
    }

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [str]);

  return <span>{display}</span>;
}
