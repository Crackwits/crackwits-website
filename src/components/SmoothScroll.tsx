"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { SCROLL_IDLE_EVENT } from "@/lib/scrollIdle";

/**
 * Smooth wheel scrolling (Lenis): the page glides between wheel and trackpad steps, so every
 * scroll-linked effect (the hero easing back, the showreel growing, reveals) moves continuously
 * instead of in jumps.
 *
 * Off for reduced motion and on touch devices, which keep their native scrolling. Scrollable
 * layers inside the page (the chat, the menu) scroll natively. It pauses whenever the page locks
 * scrolling with overflow: hidden on <body> (the intro loader, the chat on phones).
 */
export function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  // While the page scrolls, hover effects stay off (html.is-scrolling, smooth-scroll.css). Otherwise a
  // card sliding under a still cursor counts as hovered: its second image fades in and its photo starts
  // zooming mid-scroll, card after card, which is what made Selected Work stutter. They come back
  // 150ms after the last scroll, so a real mouse move still triggers them.
  useEffect(() => {
    if (!window.matchMedia("(hover: hover)").matches) return;
    const root = document.documentElement;
    let timer = 0;
    const onScroll = () => {
      if (!timer) root.classList.add("is-scrolling");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = 0;
        root.classList.remove("is-scrolling");
        window.dispatchEvent(new Event(SCROLL_IDLE_EVENT));
      }, 150);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      root.classList.remove("is-scrolling");
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.1,
      anchors: true,
      prevent: (node) => Boolean(node.closest(".wit-panel, .menu-overlay, [data-lenis-prevent]")),
    });
    lenisRef.current = lenis;

    // Follow the page's own scroll lock. Only <body> is read: Lenis locks <html> itself when stopped.
    const sync = () => {
      const style = getComputedStyle(document.body);
      if (style.overflow === "hidden" || style.overflowY === "hidden") lenis.stop();
      else lenis.start();
    };
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { attributes: true, attributeFilter: ["class", "style"] });
    sync();

    return () => {
      observer.disconnect();
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // A new page starts at the top (dropping any glide from the previous one), unless the link names a
  // section, such as /services#brand-identity-and-campaigns from the chat: then it glides there.
  useEffect(() => {
    const lenis = lenisRef.current;
    const target = window.location.hash
      ? document.getElementById(decodeURIComponent(window.location.hash.slice(1)))
      : null;
    if (!target) {
      lenis?.scrollTo(0, { immediate: true, force: true });
      return;
    }
    const timer = window.setTimeout(() => {
      if (lenis) lenis.scrollTo(target, { offset: -96, force: true });
      else target.scrollIntoView({ block: "start" });
    }, 350); // after the page transition
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
