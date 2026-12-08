"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CmsImage } from "@/components/CmsImage";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SplitWords } from "@/components/SplitWords";
import type { ServicesPageData } from "@/lib/cms/types";
import { serviceAnchor } from "@/lib/serviceAnchor";

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function ServicesPage({ data }: { data: ServicesPageData }) {
  const { services, industries } = data;
  const [menuOpen, setMenuOpen] = useState(false);
  const [heroVisible, setHeroVisible] = useState(false);
  const [industriesVisible, setIndustriesVisible] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);
  const [activeIndustry, setActiveIndustry] = useState(0);
  const [visibleServices, setVisibleServices] = useState<Set<number>>(new Set());
  const serviceRefs = useRef<(HTMLElement | null)[]>([]);
  const industriesRef = useRef<HTMLElement | null>(null);
  const footerRef = useRef<HTMLElement | null>(null);

  // Reveal each service row once it scrolls into view.
  useEffect(() => {
    const articles = serviceRefs.current.filter(Boolean) as HTMLElement[];
    if (!articles.length) return;
    if (prefersReducedMotion()) {
      setHeroVisible(true);
      setVisibleServices(new Set(services.map((_, index) => index)));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = Number((entry.target as HTMLElement).dataset.serviceIndex);
          setVisibleServices((current) => {
            if (current.has(index)) return current;
            const next = new Set(current);
            next.add(index);
            return next;
          });
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.2 },
    );
    articles.forEach((article) => observer.observe(article));
    setHeroVisible(true);
    return () => observer.disconnect();
  }, [services]);

  // One-shot reveal of the industries section.
  useEffect(() => {
    const section = industriesRef.current;
    if (!section) return;
    if (prefersReducedMotion()) {
      setIndustriesVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIndustriesVisible(true);
          observer.unobserve(section);
        }
      },
      { threshold: 0.16 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // On mobile, the industry closest to the viewport centre becomes active.
  useEffect(() => {
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    const section = industriesRef.current;
    if (!section) return;
    const links = Array.from(section.querySelectorAll(".services-industry-link"));
    if (!links.length) return;
    const updateActive = () => {
      const viewportCenter = window.innerHeight / 2;
      let closestIndex = 0;
      let closestDistance = Infinity;
      links.forEach((link, index) => {
        const rect = link.getBoundingClientRect();
        const distance = Math.abs(rect.top + rect.height / 2 - viewportCenter);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });
      setActiveIndustry(closestIndex);
    };
    updateActive();
    // At most once per frame, however many scroll events arrive.
    let frame = 0;
    const onScroll = () => {
      if (!frame)
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          updateActive();
        });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateActive);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", updateActive);
    };
  }, []);

  // Smooth scrolling while on this page.
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "smooth";
    return () => {
      root.style.scrollBehavior = previous;
    };
  }, []);

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;
    const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting), {
      threshold: 0.16,
    });
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  const active = industries[activeIndustry];

  return (
    <main className="site is-loaded services-page">
      <SiteHeader variant="header--light" menuOpen={menuOpen} setMenuOpen={setMenuOpen} />

      <section
        className={`services-page-hero${heroVisible ? " is-visible" : ""}`}
        aria-labelledby="services-page-title"
        data-header-theme="light"
      >
        <div className="services-page-intro">
          <h1 id="services-page-title">
            {data.titleLines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h1>
        </div>
        <div className="services-page-feature-list">
          {services.map((service, index) => (
            <article
              key={service.title}
              id={serviceAnchor(service.title)}
              ref={(el) => {
                serviceRefs.current[index] = el;
              }}
              data-service-index={index}
              className={`services-page-feature${visibleServices.has(index) ? " is-visible" : ""}`}
            >
              <div className="services-page-copy">
                <h2>{service.title}</h2>
                <p className="split-fade">
                  <SplitWords text={service.description} />
                </p>
              </div>
              <div className="services-page-media">
                <div className="services-page-tags" role="group" aria-label={`${service.title} services`}>
                  {service.tags.map((tag, tagIndex) => (
                    <span key={tag} style={{ "--tag-i": tagIndex } as CSSProperties}>
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="services-page-video">
                  <video autoPlay muted loop playsInline preload="metadata" src={service.video} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section
        ref={industriesRef}
        className={`services-industries${industriesVisible ? " is-visible" : ""}`}
        aria-labelledby="services-industries-title"
        data-header-theme="dark"
      >
        <div className="services-industries-inner">
          <p className="services-industries-eyebrow" id="services-industries-title">
            {data.industriesHeading}
          </p>
          <div className="services-industries-interaction">
            <div className="services-industries-image-stage" aria-live="polite">
              {active && (
                <CmsImage
                  key={active.image?.src ?? active.name}
                  className="services-industry-stage-image is-active"
                  image={active.image}
                  alt={`${active.name} industry`}
                  sizes="(max-width: 767px) 100vw, 40vw"
                  style={{ transform: `translateY(${activeIndustry * 8}px)` }}
                />
              )}
            </div>
            <div className="services-industries-list" role="list">
              {industries.map(({ name }, index) => (
                <button
                  key={name}
                  type="button"
                  role="listitem"
                  className={`services-industry-link${activeIndustry === index ? " is-active" : ""}`}
                  style={{ "--industry-i": index } as CSSProperties}
                  onPointerEnter={() => setActiveIndustry(index)}
                  onFocus={() => setActiveIndustry(index)}
                  onClick={() => setActiveIndustry(index)}
                >
                  <span className="services-industry-indicator" aria-hidden="true" />
                  {name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <SiteFooter footerRef={footerRef} visible={footerVisible} />
    </main>
  );
}
