"use client";

import Script from "next/script";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { BrandLoader } from "@/components/BrandLoader";
import { HeroAsk } from "@/components/chat/HeroAsk";
import { readAttribution } from "@/lib/attribution";
import { useInView } from "@/lib/useInView";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import type { BriefFormData } from "@/lib/cms/types";

/** Public by design (Cloudflare Turnstile site key). Empty means the widget is not rendered. */
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

type Status = "idle" | "sending" | "sent" | "error";

/** Visually hidden but still part of the form: real visitors never fill it, bots usually do. */
const HONEYPOT_STYLE = { position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 } as const;

export function BriefUsPage({ data, chat = false }: { data: BriefFormData; chat?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [heroVisible, setHeroVisible] = useState(false);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const thanksRef = useRef<HTMLDivElement | null>(null);
  const [footerRef, footerVisible] = useInView<HTMLElement>(0.16);

  useEffect(() => {
    setHeroVisible(true);
  }, []);

  const toggleService = (service: string) =>
    setSelectedServices((current) =>
      current.includes(service) ? current.filter((item) => item !== service) : [...current, service],
    );

  // Move focus to the thank-you panel so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (status === "sent") thanksRef.current?.focus();
  }, [status]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "sending") return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const text = (key: string) => String(values.get(key) ?? "");

    setStatus("sending");
    setErrorMessage("");
    try {
      const response = await fetch("/api/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: text("fullName"),
          email: text("email"),
          countryCode: text("countryCode"),
          phone: text("phone"),
          services: selectedServices,
          attribution: readAttribution(),
          website: text("website"),
          turnstileToken: text("cf-turnstile-response"),
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Something went wrong. Please try again.");
      }
      form.reset();
      setSelectedServices([]);
      setStatus("sent");
      (window as Window & { turnstile?: { reset: () => void } }).turnstile?.reset();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
      setStatus("error");
      (window as Window & { turnstile?: { reset: () => void } }).turnstile?.reset();
    }
  };

  return (
    <main className="site is-loaded briefus-page">
      <SiteHeader variant="header--light" ctaHref="/briefus" menuOpen={menuOpen} setMenuOpen={setMenuOpen} />

      <section className={`briefus-hero${heroVisible ? " is-visible" : ""}`} aria-labelledby="briefus-title">
        <div className="briefus-inner">
          <h1 id="briefus-title">
            <span>{data.title}</span>
          </h1>
          <div className="briefus-services">
            <h2>{data.servicesHeading}</h2>
            <div className="briefus-service-options">
              {data.serviceOptions.map((service) => (
                <button
                  key={service}
                  type="button"
                  className={selectedServices.includes(service) ? "is-selected" : ""}
                  onClick={() => toggleService(service)}
                >
                  {service}
                </button>
              ))}
            </div>
          </div>
          {status === "sent" && (
            <div ref={thanksRef} className="briefus-form briefus-thanks" role="status" tabIndex={-1}>
              <p className="briefus-thanks__eyebrow">{data.sentLabel}</p>
              <h2>{data.thankYouTitle}</h2>
              <p>{data.successMessage}</p>
              <button type="button" className="briefus-again" onClick={() => setStatus("idle")}>
                {data.sendAnotherLabel}
              </button>
            </div>
          )}
          <form
            className="briefus-form"
            onSubmit={handleSubmit}
            aria-busy={status === "sending"}
            hidden={status === "sent"}
          >
            <h2>{data.contactHeading}</h2>
            <div className="briefus-fields">
              <input required name="fullName" placeholder="Full Name" aria-label="Full Name" />
              <input required type="email" name="email" placeholder="Email" aria-label="Email" />
              <div className="briefus-phone">
                <select name="countryCode" defaultValue={data.defaultCountryCode} aria-label="Country code">
                  {data.countryCodes.map((code) => (
                    <option key={code}>{code}</option>
                  ))}
                </select>
                <input required name="phone" type="tel" placeholder="Phone" aria-label="Phone" />
              </div>
            </div>
            <input
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              style={HONEYPOT_STYLE}
              defaultValue=""
            />
            {TURNSTILE_SITE_KEY && (
              <>
                <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="lazyOnload" />
                <div className="cf-turnstile" data-sitekey={TURNSTILE_SITE_KEY} data-theme="light" />
              </>
            )}
            {status === "error" && (
              <div className="briefus-error" role="alert">
                <strong>{data.errorTitle}</strong>
                <span>{errorMessage}</span>
              </div>
            )}
            <button className="briefus-submit" type="submit" disabled={status === "sending"}>
              {data.submitLabel}
            </button>
            {status === "sending" && (
              <div className="briefus-sending" role="status">
                <BrandLoader />
                <p>{data.sendingMessage}</p>
              </div>
            )}
          </form>
          {chat && (
            <div className="briefus-wit">
              <h2>Rather talk it through?</h2>
              <p>Wit, our assistant, can take your brief in a short chat and answer questions about our work.</p>
              <HeroAsk
                tone="light"
                examples={["A new website for our clinic", "A rebrand before our launch", "Social media for our café"]}
                prompts={["I need a new website", "Rebrand my company", "What does Crackwits do?"]}
              />
            </div>
          )}
        </div>
      </section>

      <SiteFooter footerRef={footerRef} visible={footerVisible} />
    </main>
  );
}
