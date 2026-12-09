"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

export type FlyerProps = { id: string; advertiser: string; alt: string; width: number; height: number };

/**
 * One advertiser's flyer, labelled Sponsored. The click goes through Akazi so it can be counted, and the flyer
 * reports one view the first time at least half of it is on screen.
 */
export function FlyerView({
  flyer,
  className = "",
  sponsored = true,
}: {
  flyer: FlyerProps;
  className?: string;
  /** False where a heading above the group already says Sponsored. */
  sponsored?: boolean;
}) {
  const box = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const element = box.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        void fetch("/api/flyers/seen", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id: flyer.id }),
          keepalive: true,
        }).catch(() => {});
      },
      { threshold: 0.5 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [flyer.id]);

  return (
    <figure className={`min-w-0 print:hidden ${className}`}>
      <a
        ref={box}
        href={`/go/flyer/${flyer.id}`}
        target="_blank"
        rel="sponsored noopener"
        className="block overflow-hidden rounded-2xl border border-line bg-card hover:border-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
      >
        <Image
          src={`/flyers/${flyer.id}`}
          alt={flyer.alt || `Advert from ${flyer.advertiser}`}
          width={flyer.width}
          height={flyer.height}
          unoptimized
          className="block h-auto w-full"
        />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
      <figcaption className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-muted">
        <span className="truncate">{flyer.advertiser}</span>
        {sponsored ? <span className="shrink-0 font-semibold">Sponsored</span> : null}
      </figcaption>
    </figure>
  );
}
