"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import styles from "./motion.module.css";

function motionReduced(): boolean {
  return document.documentElement.dataset.motion === "reduce";
}

/**
 * Fades a block up as it scrolls into view. Server HTML is fully visible; on
 * mount, a block that is already on screen stays put (no flash), and only one
 * that starts below the fold is hidden until it arrives.
 */
export default function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || motionReduced() || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    el.dataset.reveal = "hidden";
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.dataset.reveal = "shown";
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`${styles.reveal} ${className ?? ""}`} style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}>
      {children}
    </div>
  );
}

/**
 * A number that counts up from zero the first time it scrolls into view. The
 * server renders the real value, so without JavaScript (or with reduced
 * motion) it simply reads correctly.
 */
export function CountUp({ value, duration = 1100, prefix = "", suffix = "" }: { value: number; duration?: number; prefix?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || motionReduced() || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    let raf = 0;
    el.textContent = `${prefix}0${suffix}`;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - (1 - t) ** 3;
        el.textContent = `${prefix}${Math.round(value * eased)}${suffix}`;
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = `${prefix}${value}${suffix}`;
    };
  }, [value, duration, prefix, suffix]);

  return <span ref={ref}>{prefix}{value}{suffix}</span>;
}
