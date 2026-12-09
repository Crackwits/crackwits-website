"use client";

import { HeaderBrand } from "@/components/HeaderBrand";
import { useRouter } from "next/navigation";
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { CmsImage } from "@/components/CmsImage";
import { HeroAsk } from "@/components/chat/HeroAsk";
import { Showreel } from "@/components/Showreel";
import { useSiteChrome } from "@/components/SiteChrome";
import { SiteFooter } from "@/components/SiteFooter";
import { MenuOverlay } from "@/components/SiteHeader";
import { SplitWords } from "@/components/SplitWords";
import type { HomeData } from "@/lib/cms/types";
import { isEntryPageView } from "@/lib/siteSession";
import { onThemeLine } from "@/lib/themeLine";
import { navigateWithViewTransition } from "@/lib/viewTransitionNav";

type CardAnimation = { frame: number; collapsedHeight: number; expandedHeight: number };

const isMobile = () => window.matchMedia("(max-width: 767px)").matches;
const isDesktop = () => window.matchMedia("(min-width: 1024px)").matches;

/** Cubic-bezier(0.16, 1, 0.3, 1) solved by bisection on x. */
function easeOutExpoLike(progress: number) {
  let low = 0;
  let high = 1;
  for (let step = 0; step < 8; step += 1) {
    const t = (low + high) / 2;
    const inv = 1 - t;
    if (3 * inv * inv * t * 0.16 + 3 * inv * t * t * 0.3 + t * t * t < progress) low = t;
    else high = t;
  }
  const t = (low + high) / 2;
  const inv = 1 - t;
  return 3 * inv * inv * t + 3 * inv * t * t + t * t * t;
}

/** The headline lines joined and split again at each sentence end ("…convention." / "Designed…"). */
function sentences(lines: string[]): string[] {
  return lines
    .join(" ")
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

export function HomePage({ data, chat = false }: { data: HomeData; chat?: boolean }) {
  const router = useRouter();
  const { header } = useSiteChrome();
  const partnerRowsMobile = useMemo(() => {
    const half = Math.ceil(data.partners.items.length / 2);
    return [data.partners.items.slice(0, half), data.partners.items.slice(half)];
  }, [data.partners.items]);
  // The "hello" loader only plays when the site is opened on the homepage;
  // arriving here from another page skips it (the page transition covers it).
  const [skipLoader] = useState(() => typeof window !== "undefined" && !isEntryPageView());
  const [loaded, setLoaded] = useState(skipLoader);
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [headerCompact, setHeaderCompact] = useState(false);
  const [headerTheme, setHeaderTheme] = useState<"dark" | "light">("dark");
  const [menuOpen, setMenuOpen] = useState(false);
  const [cursorVisible, setCursorVisible] = useState(false);
  const [sinceVisible, setSinceVisible] = useState(false);
  const [selectedWorkVisible, setSelectedWorkVisible] = useState(false);
  const [transitioned, setTransitioned] = useState(false);
  const [servicesVisible, setServicesVisible] = useState(false);
  const [partnersVisible, setPartnersVisible] = useState(false);
  const [testimonialsVisible, setTestimonialsVisible] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);
  const [activeService, setActiveService] = useState<number | null>(null);
  const [cursorLabel, setCursorLabel] = useState<"Play" | "View" | "Drag">("Play");

  const sinceRef = useRef<HTMLElement | null>(null);
  const selectedWorkRef = useRef<HTMLElement | null>(null);
  const servicesRef = useRef<HTMLElement | null>(null);
  const partnersRef = useRef<HTMLElement | null>(null);
  const testimonialsRef = useRef<HTMLElement | null>(null);
  const footerRef = useRef<HTMLElement | null>(null);
  const servicePreviewRef = useRef<HTMLDivElement | null>(null);
  const serviceRowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cursorRef = useRef<HTMLSpanElement | null>(null);
  const cursorTarget = useRef({ x: 0, y: 0 });
  const cursorPosition = useRef({ x: 0, y: 0 });
  const trackRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const detachDragListeners = useRef<(() => void) | null>(null);
  const suppressClick = useRef(false);
  const lastCardPointer = useRef("mouse");
  const testimonialRefs = useRef<(HTMLElement | null)[]>([]);
  const cardAnimations = useRef(new Map<number, CardAnimation>());
  const transitionedRef = useRef(false);

  // Eased cursor follower.
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      cursorPosition.current.x += (cursorTarget.current.x - cursorPosition.current.x) * 0.14;
      cursorPosition.current.y += (cursorTarget.current.y - cursorPosition.current.y) * 0.14;
      if (cursorRef.current) {
        cursorRef.current.style.left = `${cursorPosition.current.x}px`;
        cursorRef.current.style.top = `${cursorPosition.current.y}px`;
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("menu-is-open", menuOpen);
    return () => document.body.classList.remove("menu-is-open");
  }, [menuOpen]);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "touch") cursorTarget.current = { x: event.clientX, y: event.clientY };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useEffect(() => {
    const el = testimonialsRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setTestimonialsVisible(entry.isIntersecting), {
      threshold: 0.2,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting), {
      threshold: 0.16,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = partnersRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setPartnersVisible(entry.isIntersecting), {
      threshold: 0.2,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Mobile reveal of service rows.
  useEffect(() => {
    const rows = serviceRowRefs.current.filter((row): row is HTMLDivElement => !!row);
    if (!rows.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-mobile-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2, rootMargin: "0px 0px -8% 0px" },
    );
    rows.forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, []);

  // Align the floating service preview with the active row's heading.
  useEffect(() => {
    const preview = servicePreviewRef.current;
    const section = servicesRef.current;
    const row = activeService === null ? null : serviceRowRefs.current[activeService];
    if (!preview || !section || !row) return;
    const position = () => {
      const sectionRect = section.getBoundingClientRect();
      const top = (row.querySelector("h3") ?? row).getBoundingClientRect().top - sectionRect.top;
      preview.style.top = `${Math.max(0, top)}px`;
    };
    position();
    const frame = window.requestAnimationFrame(position);
    const resizeObserver = new ResizeObserver(position);
    serviceRowRefs.current.forEach((r) => {
      if (r) resizeObserver.observe(r);
    });
    window.addEventListener("resize", position);
    return () => {
      window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("resize", position);
    };
  }, [activeService]);

  // Loader greeting sequence + scroll-driven header/showreel.
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let interval = 0;
    let timeout = 0;
    if (!skipLoader) {
      document.body.classList.add("loader-is-active");
      if (reducedMotion) {
        setLoaded(true);
        document.body.classList.remove("loader-is-active");
      } else {
        let next = 1;
        interval = window.setInterval(() => {
          setGreetingIndex(next);
          next += 1;
          if (next === 10) {
            window.clearInterval(interval);
            timeout = window.setTimeout(() => {
              setLoaded(true);
              document.body.classList.remove("loader-is-active");
            }, 300);
          }
        }, 270);
      }
    }

    // Scroll work runs once per frame, not once per scroll event. The hero's variables are set on the
    // hero itself (the only place that reads them), so a change restyles the hero, not the whole page.
    const hero = document.getElementById("top");
    const themedSections = Array.from(document.querySelectorAll<HTMLElement>("[data-header-theme]"));
    let frame = 0;
    const update = () => {
      frame = 0;
      setHeaderCompact(window.scrollY > 24);
      const themed = themedSections.find((el) => {
        const rect = el.getBoundingClientRect();
        return rect.top <= 30 && rect.bottom > 30;
      });
      if (themed) setHeaderTheme(themed.dataset.headerTheme === "light" ? "light" : "dark");

      if (!hero || window.scrollY > hero.offsetHeight) return; // past the hero: nothing there to move
      const progress = Math.min(window.scrollY / 520, 1);
      const showreelDistance = Math.max(window.innerHeight * 0.45, 320);
      const showreelProgress = Math.min(Math.max(window.scrollY / showreelDistance, 0), 1);
      hero.style.setProperty("--scroll-progress", String(progress));
      hero.style.setProperty("--showreel-width", `${60 + showreelProgress * 40}%`);
      hero.style.setProperty("--showreel-scale", String(0.6 + showreelProgress * 0.4));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
      window.cancelAnimationFrame(frame);
      document.body.classList.remove("loader-is-active");
      window.removeEventListener("scroll", onScroll);
    };
  }, [skipLoader]);

  useEffect(() => {
    const el = servicesRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setServicesVisible(entry.isIntersecting),
      isMobile() ? { rootMargin: "0px 0px -15% 0px", threshold: 0 } : { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = sinceRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSinceVisible(true);
        observer.disconnect();
      },
      { threshold: 0.24 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = selectedWorkRef.current;
    if (!el) return;
    // One-shot: the entrance plays once; scrolling back only changes colours.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSelectedWorkVisible(true);
        observer.disconnect();
      },
      { rootMargin: "0px 0px -15% 0px", threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Dark -> light hand-off between "since" and "selected work": the colours
  // switch (and cross-fade, see motion.css) when Selected Work's top passes
  // 60% of the viewport, the same line scrolling down or up, by any input.
  useEffect(
    () =>
      onThemeLine(
        () => selectedWorkRef.current,
        (light) => {
          if (light === transitionedRef.current) return;
          transitionedRef.current = light;
          setTransitioned(light);
        },
      ),
    [],
  );

  useEffect(() => {
    const section = selectedWorkRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      (entries) => {
        // One-shot, like the section entrance: nothing replays on the way back.
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-inview");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.18 },
    );
    section.querySelectorAll(".selected-card").forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, []);

  function trackCursor(event: ReactPointerEvent) {
    cursorTarget.current = { x: event.clientX, y: event.clientY };
  }

  function onTrackPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    const track = trackRef.current;
    if (!track) return;
    const desktop = isDesktop();
    if (desktop && event.pointerType === "mouse") return;
    if (desktop) {
      event.preventDefault();
      detachDragListeners.current?.();
    }
    drag.current = { active: true, startX: event.clientX, scrollLeft: track.scrollLeft, moved: false };
    // No pointer capture: it would retarget a tap's click from the card to
    // the track, so a card could never open on touch. Below 1024px touch
    // scrolls the track natively; above it the window listeners drag it.
    if (!desktop) return;
    track.classList.add("is-dragging");

    const onMove = (moveEvent: PointerEvent) => {
      const state = drag.current;
      if (!state.active || !trackRef.current) return;
      moveEvent.preventDefault();
      if (Math.abs(moveEvent.clientX - state.startX) > 8) state.moved = true;
      trackRef.current.scrollLeft = state.scrollLeft - (moveEvent.clientX - state.startX);
    };
    const onEnd = () => {
      drag.current.active = false;
      track.classList.remove("is-dragging");
      detachDragListeners.current?.();
      detachDragListeners.current = null;
    };
    detachDragListeners.current = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
    };
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onEnd, { once: true });
    window.addEventListener("pointercancel", onEnd, { once: true });
  }

  function onTrackMouseDown(event: ReactMouseEvent<HTMLDivElement>) {
    if (event.button !== 0 || !isDesktop()) return;
    const track = trackRef.current;
    if (!track) return;
    event.preventDefault();
    drag.current = { active: true, startX: event.clientX, scrollLeft: track.scrollLeft, moved: false };
    track.classList.add("is-dragging");
    const onMove = (moveEvent: MouseEvent) => {
      const state = drag.current;
      if (!state.active || !trackRef.current) return;
      moveEvent.preventDefault();
      if (Math.abs(moveEvent.clientX - state.startX) > 8) state.moved = true;
      trackRef.current.scrollLeft = state.scrollLeft - (moveEvent.clientX - state.startX);
    };
    const onUp = () => {
      drag.current.active = false;
      track.classList.remove("is-dragging");
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp, { once: true });
  }

  function onTrackPointerEnd(event: ReactPointerEvent<HTMLDivElement>) {
    const track = trackRef.current;
    if (!track || !drag.current.active) return;
    suppressClick.current = drag.current.moved;
    drag.current.active = false;
    if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
    track.classList.remove("is-dragging");
    window.setTimeout(() => {
      suppressClick.current = false;
    }, 0);
  }

  function onTestimonialClick(index: number) {
    // Mouse users get hover-to-expand; taps toggle the card at any width.
    if ((!isMobile() && lastCardPointer.current === "mouse") || suppressClick.current) return;
    const card = testimonialRefs.current[index];
    if (!card) return;
    testimonialRefs.current.forEach((other, otherIndex) => {
      if (otherIndex !== index && other?.classList.contains("is-expanded")) collapseCard(otherIndex);
    });
    if (card.classList.contains("is-expanded") && !card.classList.contains("is-collapsing")) collapseCard(index);
    else if (!card.classList.contains("is-expanded")) expandCard(index);
  }

  function cancelCardAnimation(index: number) {
    const anim = cardAnimations.current.get(index);
    if (anim?.frame) window.cancelAnimationFrame(anim.frame);
    if (anim) anim.frame = 0;
  }

  function animateCardHeight(
    index: number,
    card: HTMLElement,
    from: number,
    to: number,
    duration: number,
    onDone: () => void,
  ) {
    cancelCardAnimation(index);
    const anim = cardAnimations.current.get(index) ?? { frame: 0, collapsedHeight: from, expandedHeight: to };
    anim.collapsedHeight = anim.collapsedHeight || from;
    anim.expandedHeight = to;
    cardAnimations.current.set(index, anim);
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(Math.max((now - start) / duration, 0), 1);
      const eased = easeOutExpoLike(progress);
      card.style.height = `${from + (to - from) * eased}px`;
      if (progress < 1) anim.frame = window.requestAnimationFrame(step);
      else {
        anim.frame = 0;
        onDone();
      }
    };
    anim.frame = window.requestAnimationFrame(step);
  }

  function expandCard(index: number) {
    const card = testimonialRefs.current[index];
    if (!card) return;
    const currentHeight = card.getBoundingClientRect().height;
    const anim = cardAnimations.current.get(index) ?? {
      frame: 0,
      collapsedHeight: Number.parseFloat(window.getComputedStyle(card).height) || currentHeight,
      expandedHeight: currentHeight,
    };
    cardAnimations.current.set(index, anim);
    cancelCardAnimation(index);
    card.classList.remove("is-collapsing", "is-collapsed");
    card.classList.add("is-expanded");
    card.style.height = `${currentHeight}px`;
    card.classList.add("is-measuring");
    card.style.height = "auto";
    const expandedHeight = Math.max(card.scrollHeight, anim.collapsedHeight);
    card.style.height = `${currentHeight}px`;
    card.classList.remove("is-measuring");
    anim.expandedHeight = expandedHeight;
    animateCardHeight(index, card, currentHeight, expandedHeight, isMobile() ? 360 : 1400, () => {
      card.style.height = "auto";
    });
  }

  function collapseCard(index: number) {
    const card = testimonialRefs.current[index];
    if (!card) return;
    const anim = cardAnimations.current.get(index);
    const currentHeight = card.getBoundingClientRect().height;
    const collapsedHeight = anim?.collapsedHeight || 234;
    cancelCardAnimation(index);
    card.classList.add("is-expanded", "is-collapsing", "is-collapsed");
    card.style.height = `${currentHeight}px`;
    animateCardHeight(index, card, currentHeight, collapsedHeight, isMobile() ? 360 : 1200, () => {
      card.classList.remove("is-expanded", "is-collapsing", "is-measuring");
      card.style.height = `${collapsedHeight}px`;
    });
  }

  return (
    <main className={loaded ? "site is-loaded" : "site"}>
      <div className="loader" aria-hidden={loaded}>
        <div className="loader-greeting" aria-hidden="true">
          {data.greetings.map((word, index) => (
            <div
              key={word}
              className={`loader-word${index === greetingIndex ? " is-active" : ""}${index === greetingIndex - 1 ? " is-leaving" : ""}`}
              dir={index === 1 ? "rtl" : "auto"}
            >
              <span>{word}</span>
              <i />
            </div>
          ))}
        </div>
      </div>
      <span
        ref={cursorRef}
        className={`play-control${cursorVisible ? " is-visible" : ""}${cursorLabel === "View" ? " play-control--case" : ""}`}
        aria-hidden="true"
      >
        {cursorLabel}
      </span>
      <header
        className={`header${headerCompact ? " header--compact" : ""}${headerTheme === "light" ? " header--light" : ""}${menuOpen ? " header--menu-open" : ""}`}
      >
        <HeaderBrand hardNavEmblem />
        <div className="header-actions">
          <a className="header-cta" href={header.ctaHref}>
            {header.ctaLabel}
          </a>
          <button
            className="menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
          </button>
        </div>
      </header>
      <MenuOverlay open={menuOpen} onClose={() => setMenuOpen(false)} />
      <section className="hero" id="top" data-header-theme="dark">
        <div className="headline-clip">
          <h1 className="hero-title">
            {/* One sentence per line, whatever line breaks the CMS lines carry. */}
            {sentences(data.heroDesktop).map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h1>
          <h1 className="hero-title-mobile" aria-label={data.heroMobile.join(" ")}>
            {data.heroMobile.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h1>
        </div>
        {chat && <HeroAsk tone="dark" className="hero-ask" />}
        <Showreel src={data.showreel} label="Crackwits showreel" />
      </section>
      <section
        ref={sinceRef}
        className={`since-section${sinceVisible ? " is-visible" : ""}${transitioned ? " is-transitioned" : ""}`}
        aria-label={data.since.eyebrow}
        data-header-theme={transitioned ? "light" : "dark"}
      >
        <p className="since-intro-eyebrow">{data.since.eyebrow}</p>
        <h2 className="since-intro-title">
          <SplitWords text={data.since.title} mask />
        </h2>
        <p className="since-intro-copy">
          <SplitWords text={data.since.copy} />
        </p>
      </section>
      <section
        ref={selectedWorkRef}
        className={`selected-work${selectedWorkVisible ? " is-visible" : ""}${transitioned ? " is-transitioned" : ""}`}
        aria-labelledby="selected-work-title"
        data-header-theme={transitioned ? "light" : "dark"}
      >
        <div className="selected-work-container">
          <div className="selected-work-intro">
            <p className="selected-work-eyebrow">{data.selectedWork.eyebrow}</p>
            <h2 id="selected-work-title">
              {data.selectedWork.titleLines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h2>
          </div>
          <div
            className="selected-work-grid"
            onPointerEnter={(event) => {
              trackCursor(event);
              setCursorLabel("View");
              setCursorVisible(true);
            }}
            onPointerMove={trackCursor}
            onPointerLeave={() => setCursorVisible(false)}
          >
            {data.selectedWork.items.map((item) => {
              const href = `/work/${item.slug}`;
              return (
                <a
                  key={item.slug}
                  className="selected-card"
                  href={href}
                  onClick={(event) => navigateWithViewTransition(event, href, (to) => router.push(to))}
                >
                  <div className={`selected-card-image${item.hover ? " selected-card-image--hover" : ""}`}>
                    <CmsImage
                      className={item.defaultImageClass ? "selected-card-image-default" : ""}
                      image={item.image}
                      alt={`${item.name} project`}
                      sizes="(max-width: 767px) 100vw, 50vw"
                    />
                    {item.hover && (
                      <CmsImage
                        className="selected-card-image-hover"
                        image={item.hover}
                        alt=""
                        aria-hidden="true"
                        sizes="(max-width: 767px) 100vw, 50vw"
                      />
                    )}
                  </div>
                  <p className="selected-card-category">{item.category}</p>
                  <h3>{item.name}</h3>
                </a>
              );
            })}
          </div>
        </div>
      </section>
      <section
        ref={servicesRef}
        id="services"
        className={`services-section${servicesVisible ? " is-visible" : ""}`}
        onPointerLeave={() => setActiveService(null)}
        data-header-theme="light"
      >
        <p className="services-eyebrow">{data.services.eyebrow}</p>
        <div className="services-heading-clip">
          <h2>
            <span className="services-heading-line">{data.services.headingLines[0]}</span>
            <span className="services-mobile-break">
              <br />
            </span>{" "}
            <span className="services-heading-line">{data.services.headingLines[1]}</span>
          </h2>
        </div>
        <div className="services-list">
          {data.services.items.map(({ number, title, video, tags: details }, index) => (
            <div
              key={number}
              ref={(el) => {
                serviceRowRefs.current[index] = el;
              }}
              className={`service-row${activeService === index ? " is-active" : ""}`}
              onPointerEnter={() => setActiveService(index)}
              onClick={() => setActiveService(activeService === index ? null : index)}
            >
              <span className="service-number">{number}</span>
              <div className="service-row-main">
                <h3>{title}</h3>
                <div className="service-details">
                  <div className="service-details-inner">
                    {details.map((detail) => (
                      <span key={detail}>{detail}</span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="service-mobile-image">
                <video autoPlay muted loop playsInline src={video} />
              </div>
              <span className="service-divider" />
              {activeService === index && <span className="service-image-source" data-src={video} />}
            </div>
          ))}
        </div>
        <div
          ref={servicePreviewRef}
          className={`service-preview${activeService === null ? "" : " is-visible"}`}
          aria-hidden="true"
        >
          <div className="service-preview-frame">
            <video
              key={activeService ?? 0}
              autoPlay
              muted
              loop
              playsInline
              src={activeService === null ? data.services.items[0].video : data.services.items[activeService].video}
            />
          </div>
        </div>
      </section>
      <section
        ref={partnersRef}
        className={`partners-section${partnersVisible ? " is-visible" : ""}`}
        aria-labelledby="partners-title"
        data-header-theme="light"
      >
        <p className="partners-eyebrow">{data.partners.eyebrow}</p>
        <div className="partners-heading-clip">
          <h2 id="partners-title">{data.partners.heading}</h2>
        </div>
        <div className="partners-carousel" role="group" aria-label="Our partners">
          <div className="partners-track partners-track--desktop">
            {[0, 1].map((copy) =>
              data.partners.items.map(({ logo, name, width, height }) => (
                <div key={`${copy}-${logo}`} className="partner-logo">
                  <img
                    src={logo}
                    alt={copy === 0 ? name : ""}
                    width={width}
                    height={height}
                    style={{ "--logo-h": height } as CSSProperties}
                  />
                </div>
              )),
            )}
          </div>
          {partnerRowsMobile.map((row, rowIndex) => (
            <div
              key={rowIndex}
              className={`partners-track partners-track--mobile${rowIndex === 1 ? " partners-track--mobile-second" : ""}`}
              aria-hidden="true"
            >
              {[0, 1].map((copy) =>
                row.map(({ logo, width, height }) => (
                  <div key={`mobile-${copy}-${logo}`} className="partner-logo">
                    <img
                      src={logo}
                      alt=""
                      width={width}
                      height={height}
                      style={{ "--logo-h": height } as CSSProperties}
                    />
                  </div>
                )),
              )}
            </div>
          ))}
        </div>
      </section>
      <section
        ref={testimonialsRef}
        className={`testimonials-section${testimonialsVisible ? " is-visible" : ""}`}
        aria-labelledby="testimonials-title"
        data-header-theme="light"
      >
        <p className="testimonials-eyebrow">{data.testimonials.eyebrow}</p>
        <div className="testimonials-heading-clip">
          <h2 id="testimonials-title">
            {data.testimonials.headingLines.map((line, lineIndex) => (
              <Fragment key={line}>
                {lineIndex > 0 && <br />}
                {line}
              </Fragment>
            ))}
          </h2>
        </div>
        <div
          ref={trackRef}
          className="testimonial-track"
          onPointerEnter={(event) => {
            trackCursor(event);
            setCursorLabel("Drag");
            setCursorVisible(true);
          }}
          onPointerMove={trackCursor}
          onPointerLeave={() => setCursorVisible(false)}
          onPointerDown={onTrackPointerDown}
          onMouseDown={onTrackMouseDown}
          onPointerUp={onTrackPointerEnd}
          onPointerCancel={onTrackPointerEnd}
        >
          {data.testimonials.items.map((testimonial, index) => (
            <article
              key={testimonial.name}
              ref={(el) => {
                testimonialRefs.current[index] = el;
              }}
              className="testimonial-card is-collapsed"
              onPointerDown={(event) => {
                lastCardPointer.current = event.pointerType;
              }}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse" && !isMobile()) expandCard(index);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse" && !isMobile()) collapseCard(index);
              }}
              onClick={() => onTestimonialClick(index)}
            >
              <div className="testimonial-card-copy-wrap">
                <p className="testimonial-card-copy testimonial-card-copy--short">{testimonial.quote}</p>
                <p className="testimonial-card-copy testimonial-card-copy--full">{testimonial.quote}</p>
              </div>
              <div className="testimonial-card-author">
                <p className="testimonial-name">{testimonial.name}</p>
                <p className="testimonial-role">{testimonial.role}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
      <SiteFooter footerRef={footerRef} visible={footerVisible} />
    </main>
  );
}
