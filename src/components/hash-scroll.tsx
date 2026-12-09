"use client";

import { useEffect } from "react";

/**
 * Jump to the section named in the address (as in /terms#privacy) once the page has loaded. The browser's own
 * jump runs before a long streamed page has its full height, so links to sections far down land at the top.
 */
export function HashScroll() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const target = document.getElementById(id);
    if (target && Math.abs(target.getBoundingClientRect().top) > 200) target.scrollIntoView();
  }, []);
  return null;
}
