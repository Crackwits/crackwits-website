"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { CmsImage } from "@/components/CmsImage";
import type { WorkPageData } from "@/lib/cms/types";
import { navigateWithViewTransition } from "@/lib/viewTransitionNav";

export function WorkPage({ data }: { data: WorkPageData }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [heroVisible, setHeroVisible] = useState(false);
  const [cursorVisible, setCursorVisible] = useState(false);
  const [cursorPosition, setCursorPosition] = useState({ x: 0, y: 0 });
  const [footerVisible, setFooterVisible] = useState(false);
  const [darkImageUnderHeader, setDarkImageUnderHeader] = useState(false);
  const footerRef = useRef<HTMLElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const visibleBrands =
    activeFilter === "ALL" ? data.brands : data.brands.filter((brand) => brand.category === activeFilter);

  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "smooth";
    return () => {
      root.style.scrollBehavior = previous;
    };
  }, []);

  useEffect(() => {
    setHeroVisible(true);
  }, []);

  // Sample the luminance of the card image behind the header to pick its contrast. Reading an image's
  // pixels makes the browser decode it on the main thread; done on every scroll frame, that is what made
  // this page stutter. So each image is read once, after it has decoded in the background and the
  // browser is idle, and remembered; until then the header keeps its colour.
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const darkness = new WeakMap<HTMLImageElement, boolean>();
    const pending = new WeakSet<HTMLImageElement>();
    const idle = (fn: () => void) => {
      if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(fn, { timeout: 500 });
      else setTimeout(fn, 50);
    };
    let disposed = false;
    const measure = (image: HTMLImageElement) => {
      let dark = false;
      try {
        if (ctx) {
          ctx.drawImage(
            image,
            Math.floor(image.naturalWidth / 2),
            Math.floor(image.naturalHeight / 2),
            1,
            1,
            0,
            0,
            1,
            1,
          );
          const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
          dark = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.38;
        }
      } catch {
        dark = false;
      }
      darkness.set(image, dark);
    };
    const sample = () => {
      // By position, not elementsFromPoint: mid-scroll the cards ignore the pointer (SmoothScroll).
      const x = Math.max(20, window.innerWidth * 0.25);
      const y = 30;
      const card = Array.from(document.querySelectorAll<HTMLElement>(".work-card-image")).find((el) => {
        const rect = el.getBoundingClientRect();
        return rect.left <= x && rect.right >= x && rect.top <= y && rect.bottom >= y;
      });
      const image = card?.querySelector("img") ?? null;
      if (!image) {
        setDarkImageUnderHeader(false);
        return;
      }
      const known = darkness.get(image);
      if (known !== undefined) {
        setDarkImageUnderHeader(known);
        return;
      }
      if (pending.has(image)) return;
      pending.add(image);
      const done = () =>
        idle(() => {
          if (disposed) return;
          if (image.naturalWidth) measure(image);
          else darkness.set(image, false); // broken image: keep the default header
          schedule();
        });
      // Not loaded yet (lazy): measure once it loads, never retry in a loop.
      if (!image.complete)
        image.addEventListener(
          "load",
          () =>
            image
              .decode()
              .catch(() => undefined)
              .then(done),
          { once: true },
        );
      else
        image
          .decode()
          .catch(() => undefined)
          .then(done);
    };
    let frame = 0;
    const schedule = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          sample();
        });
    };
    sample();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [activeFilter]);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const cards = Array.from(grid.querySelectorAll(".work-card"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cards.forEach((card) => card.classList.add("is-scroll-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-scroll-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [activeFilter]);

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;
    const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting), {
      threshold: 0.16,
    });
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  const trackCursor = (event: ReactPointerEvent) => {
    if (event.pointerType !== "touch") setCursorPosition({ x: event.clientX, y: event.clientY });
  };

  return (
    <main className="site is-loaded work-page">
      <span
        className={`play-control play-control--case${cursorVisible ? " is-visible" : ""}`}
        style={{ left: cursorPosition.x, top: cursorPosition.y }}
        aria-hidden="true"
      >
        View
      </span>
      <SiteHeader variant={darkImageUnderHeader ? "" : "header--light"} menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
      <section className={`work-hero${heroVisible ? " is-visible" : ""}`} aria-labelledby="work-title">
        <div className="work-container">
          <div className="work-intro">
            <h1 id="work-title">
              {data.titleLines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h1>
          </div>
          <nav className="work-filters" aria-label="Filter projects">
            {data.filters.map((filter) => (
              <button
                key={filter}
                type="button"
                className={activeFilter === filter.toUpperCase() ? "is-active" : ""}
                onClick={() => setActiveFilter(filter.toUpperCase())}
              >
                {filter}
              </button>
            ))}
          </nav>
          <div
            ref={gridRef}
            className="work-grid"
            onPointerEnter={(event) => {
              trackCursor(event);
              setCursorVisible(true);
            }}
            onPointerMove={trackCursor}
            onPointerLeave={() => setCursorVisible(false)}
          >
            {visibleBrands.map((brand, index) => {
              const href = `/work/${brand.slug}`;
              return (
                <a
                  key={brand.slug}
                  className="work-card"
                  style={{ "--work-card-delay": `${Math.min(index * 0.1, 0.8)}s` } as CSSProperties}
                  href={href}
                  onClick={(event) => navigateWithViewTransition(event, href, (to) => router.push(to))}
                >
                  <div className="work-card-image work-card-image--hover">
                    <CmsImage
                      image={brand.thumbnail}
                      alt={`${brand.name} project`}
                      sizes="(max-width: 767px) 100vw, 50vw"
                      // The first row is above the fold: load it eagerly so the page's largest image appears quickly.
                      priority={index < 2}
                    />
                    <CmsImage
                      className="work-card-image-hover"
                      image={brand.hover}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      sizes="(max-width: 767px) 100vw, 50vw"
                    />
                  </div>
                  <p className="work-card-category">{brand.category}</p>
                  <h2>{brand.name}</h2>
                </a>
              );
            })}
          </div>
        </div>
      </section>
      <SiteFooter footerRef={footerRef} visible={footerVisible} />
    </main>
  );
}
