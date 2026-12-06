"use client";

import { useEffect, useRef, useState } from "react";

const format = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

/** Counts up to the value once when it first shows; people who prefer less motion see the number at once. */
export function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [shown, setShown] = useState(value);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || value === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const duration = Math.min(1400, 500 + Math.log10(Math.max(10, value)) * 220);
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - (1 - t) ** 3;
          setShown(t === 1 ? value : Number.isInteger(value) ? Math.round(value * eased) : Math.round(value * eased * 10) / 10);
          if (t < 1) frame = requestAnimationFrame(step);
        };
        setShown(0);
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  return (
    <span ref={ref} className="tabular-nums">
      <span aria-hidden="true">
        {format.format(shown)}
        {suffix}
      </span>
      <span className="sr-only">
        {format.format(value)}
        {suffix}
      </span>
    </span>
  );
}
