"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/** Width of each word in the box's own font, measured off the page so the heading's text stays clean. */
function measureWords(box: HTMLElement, words: string[]) {
  const style = getComputedStyle(box);
  const probe = document.createElement("span");
  probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;left:-9999px;top:0;font:${style.font};letter-spacing:${style.letterSpacing};`;
  document.body.append(probe);
  const widths = words.map((word) => {
    probe.textContent = word;
    return probe.getBoundingClientRect().width;
  });
  probe.remove();
  return widths;
}

/**
 * One word of a heading that flips through alternatives. The page and search engines get the first word; people
 * who prefer less motion keep seeing it. The box eases to each word's width so the rest of the line does not jump.
 */
export function RotatingWord({ words, interval = 2500 }: { words: string[]; interval?: number }) {
  const [index, setIndex] = useState(0);
  const [widths, setWidths] = useState<number[] | null>(null);
  const box = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (box.current) setWidths(measureWords(box.current, words));
  }, [words]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onResize = () => box.current && setWidths(measureWords(box.current, words));
    const timer = window.setInterval(() => {
      // Hidden tabs skip a turn instead of piling up changes.
      if (document.visibilityState === "visible") setIndex((current) => (current + 1) % words.length);
    }, interval);
    window.addEventListener("resize", onResize);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("resize", onResize);
    };
  }, [interval, words]);

  return (
    <span
      ref={box}
      className="inline-block whitespace-nowrap transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
      style={widths ? { width: Math.ceil(widths[index]) } : undefined}
    >
      <span key={index} className={`inline-block ${index === 0 ? "" : "akazi-flip"}`}>
        {words[index]}
      </span>
    </span>
  );
}
