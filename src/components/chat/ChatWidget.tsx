"use client";

import { Fragment, useCallback, useMemo, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ReactMarkdown from "react-markdown";

import { useSiteChrome } from "@/components/SiteChrome";
import { readAttribution } from "@/lib/attribution";

import { cardLinks, linksServices, SERVICES_HREF, type ChatCard, type ChatService } from "./cards";
import { ASK_EVENT } from "./events";
import { serviceAnchor } from "@/lib/serviceAnchor";
import { isScrolling, SCROLL_IDLE_EVENT } from "@/lib/scrollIdle";

/**
 * Wit, the site chat: a launcher on every page that opens a panel where visitors ask about Crackwits
 * or brief the team. Ported from the old site's chat and restyled to this site (styles in chat.css).
 *
 * The conversation, including the model's own content blocks (which must be sent back unchanged), lives
 * in sessionStorage, so it survives page loads within the visit.
 */

type ApiMessage = { role: "user" | "assistant"; content: unknown };
type Bubble = { from: "visitor" | "assistant"; text: string };
type Saved = { ref: string; history: ApiMessage[]; bubbles: Bubble[] };
type Choices = { multi: boolean; items: string[] };

const STORAGE_KEY = "crackwits-chat-v1";
const TEASER_KEY = "crackwits-chat-teaser";
const GREETING: Bubble = {
  from: "assistant",
  text: "Hi, I'm Wit, the Crackwits assistant. Ask me about our work and services, or tell me about your project and I'll help you brief the team.",
};
/** A suggested reply the widget handles itself: close the chat, keep the conversation. */
const KEEP_BROWSING = "Keep browsing";
const STARTERS = ["What does Crackwits do?", "Show me some of your work", "I want to brief you on a project"];
/** Next steps are always a single tap, even if a reply marks them as multi. */
const NEXT_STEPS = new Set([
  "keep browsing",
  "start a brief",
  "brief another project",
  "show related projects",
  "tell you more",
  "show me case studies",
]);
const MARKER = /\[\[\s*(options|multi)\s*:([^\]]*)\]\]/g;
const GENERIC_ERROR = "Something went wrong. Please try again.";

/**
 * Wit ends each reply with a line like [[options: A | B]] or [[multi: A | B | C]]. Split that off:
 * the text to show, and the buttons to offer. While a reply streams, a half-written marker is hidden too.
 */
function parseReply(raw: string): { text: string; choices: Choices | null } {
  let choices: Choices | null = null;
  for (const match of raw.matchAll(MARKER)) {
    const items = match[2]
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);
    const nextSteps = items.some((item) => NEXT_STEPS.has(item.toLowerCase()));
    choices = items.length ? { multi: match[1] === "multi" && !nextSteps, items } : null;
  }
  const text = raw
    .replace(MARKER, "")
    .replace(/\[\[[^\]]*$/, "")
    .trim();
  return { text, choices };
}

const newRef = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

function load(): Saved | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

function save(state: Saved): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private mode or storage full: the chat still works for this page view.
  }
}

/** Confetti for the brief-sent moment: fixed directions, site greys and ink. */
const CONFETTI = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const dist = 90 + (i % 3) * 35;
  return {
    dx: Math.round(Math.cos(angle) * dist),
    dy: Math.round(Math.sin(angle) * dist * 0.8 - 20),
    rot: (i % 2 ? 1 : -1) * (120 + i * 17),
    color: ["#252325", "#a9a6b0", "#51565b", "#e6e4e9"][i % 4],
  };
});

export function ChatWidget({ cards = [], services = [] }: { cards?: ChatCard[]; services?: ChatService[] }) {
  const { header } = useSiteChrome();
  const cardMap = useMemo(() => new Map(cards.map((card) => [card.href, card])), [cards]);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [ref, setRef] = useState("");
  const [history, setHistory] = useState<ApiMessage[]>([]);
  const [bubbles, setBubbles] = useState<Bubble[]>([GREETING]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [celebrate, setCelebrate] = useState(false);
  const [teaser, setTeaser] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const saved = load();
    if (saved) {
      setRef(saved.ref);
      setHistory(saved.history);
      setBubbles(saved.bubbles.length ? saved.bubbles : [GREETING]);
    } else {
      setRef(newRef());
    }
  }, []);

  useEffect(() => {
    if (ref) save({ ref, history, bubbles });
  }, [ref, history, bubbles]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [bubbles, open]);

  useEffect(() => {
    if (!open) return;
    // On touch screens, opening the keyboard straight away would cover the answer buttons.
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
    // Full screen on phones: keep the page behind from scrolling.
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  // A one-time hint above the launcher, a few seconds into the first visit of the session.
  useEffect(() => {
    let seen = true;
    try {
      seen = sessionStorage.getItem(TEASER_KEY) === "1";
    } catch {
      // No storage: skip the hint rather than show it on every page.
    }
    if (seen) return;
    const show = window.setTimeout(() => setTeaser(true), 5000);
    const hide = window.setTimeout(() => setTeaser(false), 14000);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, []);

  useEffect(() => {
    if (!open && !teaser) return;
    try {
      sessionStorage.setItem(TEASER_KEY, "1");
    } catch {
      // Ignored: the hint may show again next page, which is harmless.
    }
    if (open) setTeaser(false);
  }, [open, teaser]);

  useEffect(() => {
    if (!celebrate) return;
    const timer = window.setTimeout(() => setCelebrate(false), 2600);
    return () => window.clearTimeout(timer);
  }, [celebrate]);

  const close = useCallback(() => {
    setOpen(false);
    launcherRef.current?.focus();
  }, []);

  // The launcher flips between ink and cream to stand out from whatever section is behind it.
  const [onDark, setOnDark] = useState(false);
  useEffect(() => {
    let frame = 0;
    const probe = () => {
      frame = 0;
      const button = launcherRef.current;
      if (!button || isScrolling()) return; // sections are hidden from hit-testing mid-scroll: keep the colour
      const box = button.getBoundingClientRect();
      const behind = document
        .elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)
        .find((el) => !el.closest(".wit-launcher, .wit-teaser, .wit-panel"));
      setOnDark(behind ? isDark(behind) : false);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(probe);
    };
    schedule();
    const settle = window.setTimeout(schedule, 1500); // after the loader and page transition
    window.addEventListener("scroll", schedule, { passive: true }); // live where there is no hover pause (touch)
    window.addEventListener(SCROLL_IDLE_EVENT, schedule);
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener(SCROLL_IDLE_EVENT, schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  // A card opens its page; on phones the chat covers the page, so it closes to show it.
  const openCard = useCallback(() => {
    if (window.matchMedia("(max-width: 767px)").matches) setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setDraft("");
    setError("");
    setPicked([]);
    setBusy(true);
    setBubbles((current) => [...current, { from: "visitor", text: message }, { from: "assistant", text: "" }]);

    const appendToReply = (chunk: string) =>
      setBubbles((current) => {
        const next = [...current];
        const last = next[next.length - 1];
        next[next.length - 1] = { ...last, text: last.text + chunk };
        return next;
      });

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history, message, ref, attribution: readAttribution() }),
      });
      if (!response.ok || !response.body) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? GENERIC_ERROR);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line) continue;
          const event = JSON.parse(line) as {
            type: string;
            text?: string;
            messages?: ApiMessage[];
            error?: string;
            briefSent?: boolean;
          };
          if (event.type === "text" && event.text) appendToReply(event.text);
          else if (event.type === "done") {
            setHistory((current) => [...current, ...(event.messages ?? [])]);
            if (event.briefSent) setCelebrate(true);
          } else if (event.type === "error") throw new Error(event.error ?? GENERIC_ERROR);
        }
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : GENERIC_ERROR);
      // Drop the empty reply bubble and give the visitor their words back.
      setBubbles((current) => (current[current.length - 1]?.text ? current : current.slice(0, -2)));
      setDraft(message);
    } finally {
      setBusy(false);
    }
  }

  // The "Ask Wit" bars open the chat with a message already sent.
  const sendRef = useRef(send);
  sendRef.current = send;
  useEffect(() => {
    const onAsk = (event: Event) => {
      const message = (event as CustomEvent<{ message?: string }>).detail?.message ?? "";
      setOpen(true);
      if (message.trim()) void sendRef.current(message);
    };
    window.addEventListener(ASK_EVENT, onAsk);
    return () => window.removeEventListener(ASK_EVENT, onAsk);
  }, []);

  function restart() {
    setHistory([]);
    setBubbles([GREETING]);
    setError("");
    setPicked([]);
    setRef(newRef());
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void send(draft);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send(draft);
    }
  }

  const showStarters = bubbles.length === 1 && !busy;
  const last = bubbles[bubbles.length - 1];
  const choices = !busy && bubbles.length > 1 && last?.from === "assistant" ? parseReply(last.text).choices : null;
  const items = choices?.items ?? (showStarters ? STARTERS : []);
  // Replies get a fresh key so their buttons replay the entrance each time.
  const choiceKey = `${bubbles.length}-${choices ? "c" : "s"}`;

  const togglePick = (item: string) =>
    setPicked((current) => (current.includes(item) ? current.filter((x) => x !== item) : [...current, item]));

  return (
    <>
      <div className={`wit-teaser${teaser && !open ? "" : " is-hidden"}`} aria-hidden={!teaser || open}>
        <button
          type="button"
          className="wit-teaser__body"
          onClick={() => setOpen(true)}
          tabIndex={teaser && !open ? 0 : -1}
        >
          <strong>Planning a project?</strong>
          Tell us about it here. It takes about two minutes.
        </button>
        <button
          type="button"
          className="wit-teaser__close"
          onClick={() => setTeaser(false)}
          aria-label="Dismiss"
          tabIndex={teaser && !open ? 0 : -1}
        >
          ×
        </button>
      </div>

      <button
        ref={launcherRef}
        type="button"
        className={`wit-launcher${onDark ? " is-on-dark" : ""}${open ? " is-hidden" : ""}`}
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-controls="wit-chat"
      >
        <span className="wit-launcher__ring" aria-hidden="true" />
        <span className="wit-launcher__avatar" aria-hidden="true">
          {header.emblem && <img src={header.emblem.src} alt="" width={16} height={17} />}
          <span className="wit-launcher__dot" />
        </span>
        <span className="wit-launcher__text">
          <span className="wit-launcher__title">Ask Wit</span>
          <span className="wit-launcher__sub">or brief us in 2 minutes</span>
        </span>
      </button>

      <section
        id="wit-chat"
        role="dialog"
        aria-label="Chat with Wit, the Crackwits assistant"
        aria-hidden={!open}
        inert={!open}
        className={`wit-panel${open ? " is-open" : ""}`}
      >
        <header className="wit-head">
          <div className="wit-head__who">
            <span className="wit-avatar" aria-hidden="true">
              {header.emblem && <img src={header.emblem.src} alt="" width={20} height={21} />}
              <span className="wit-avatar__live" />
            </span>
            <div>
              <p className="wit-head__name">
                Wit <span>by Crackwits</span>
              </p>
              <p className="wit-head__status" aria-live="polite">
                {busy ? "Typing…" : "Ask anything, or brief us on your project"}
              </p>
            </div>
          </div>
          <div className="wit-head__actions">
            <button type="button" className="wit-head__new" onClick={restart}>
              New chat
            </button>
            <button type="button" className="wit-head__close" onClick={close} aria-label="Close chat">
              ×
            </button>
          </div>
        </header>

        <div ref={listRef} className="wit-list" aria-live="polite">
          {bubbles.map((bubble, i) => {
            const shown = bubble.from === "assistant" ? parseReply(bubble.text).text : bubble.text;
            const isLast = i === bubbles.length - 1;
            const typing = busy && isLast;
            if (!shown && !typing) return null;
            // Only the latest exchange animates (and replays when the panel opens).
            const fresh = i >= bubbles.length - 2 ? " is-fresh" : "";
            return bubble.from === "visitor" ? (
              <Fragment key={i}>
                {/* The visitor's signature opens each group of their messages, like Wit's. */}
                {bubbles[i - 1]?.from !== "visitor" && (
                  <p className={`wit-by wit-by--me${fresh}`} aria-hidden="true">
                    Me
                    <span className="wit-by__mark wit-by__mark--me">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" />
                        <path
                          d="M4.5 20c1.4-3.6 4.2-5.5 7.5-5.5s6.1 1.9 7.5 5.5"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  </p>
                )}
                <p className={`wit-msg wit-msg--visitor${fresh}`}>{bubble.text}</p>
              </Fragment>
            ) : (
              <Fragment key={i}>
                {/* Wit's signature opens each group of its replies. */}
                {bubbles[i - 1]?.from !== "assistant" && (
                  <p className={`wit-by${fresh}`} aria-hidden="true">
                    <span className="wit-by__mark">
                      {header.emblem && <img src={header.emblem.src} alt="" width={11} height={12} />}
                    </span>
                    Wit
                  </p>
                )}
                <div
                  className={`wit-msg wit-msg--wit${fresh}${typing && shown ? " is-streaming" : ""}${shown ? "" : " is-thinking"}`}
                >
                  {shown ? (
                    <ReactMarkdown
                      components={{
                        // A case study or insight shows as a card under the reply: the link reads as text.
                        a: ({ href, children }) =>
                          href && (cardMap.has(href) || (href === SERVICES_HREF && services.length > 0)) ? (
                            <strong>{children}</strong>
                          ) : (
                            <a
                              href={href}
                              {...(href?.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                            >
                              {children}
                            </a>
                          ),
                      }}
                    >
                      {shown}
                    </ReactMarkdown>
                  ) : (
                    <span className="wit-thinking" role="status">
                      Thinking
                    </span>
                  )}
                </div>
                {shown && !typing && (
                  <ChatCards cards={cardLinks(bubble.text, cardMap)} fresh={Boolean(fresh)} onOpen={openCard} />
                )}
                {shown && !typing && services.length > 0 && linksServices(bubble.text) && (
                  <ChatServices services={services} fresh={Boolean(fresh)} onOpen={openCard} />
                )}
              </Fragment>
            );
          })}

          {error && (
            <p role="alert" className="wit-error">
              {error}
            </p>
          )}
        </div>

        {celebrate && (
          <div className="wit-celebrate" aria-live="polite">
            {CONFETTI.map((c, i) => (
              <span
                key={i}
                className="wit-confetti"
                style={{
                  background: c.color,
                  ["--dx" as string]: `${c.dx}px`,
                  ["--dy" as string]: `${c.dy}px`,
                  ["--rot" as string]: `${c.rot}deg`,
                }}
              />
            ))}
            <div className="wit-celebrate__pill">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="11" fill="#fff" />
                <path
                  className="wit-check"
                  d="M7 12.5l3.2 3.2L17 9"
                  stroke="#252325"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Brief sent to the team
            </div>
          </div>
        )}

        {/* Answer buttons sit just above the input, where the thumb is. */}
        {items.length > 0 && !busy && (
          <div
            key={choiceKey}
            className="wit-choices"
            role="group"
            aria-label={choices?.multi ? "Choose any that apply" : "Suggested replies"}
          >
            {choices?.multi && <p className="wit-choices__hint wit-chip-in">Choose any that apply, then send</p>}
            <div className="wit-choices__row">
              {items.map((item, i) => {
                const on = picked.includes(item);
                return (
                  <span key={item} className="wit-chip-in" style={{ animationDelay: `${120 + i * 45}ms` }}>
                    <button
                      type="button"
                      className={`wit-chip${on ? " is-selected" : ""}`}
                      aria-pressed={choices?.multi ? on : undefined}
                      onClick={() =>
                        choices?.multi ? togglePick(item) : item === KEEP_BROWSING ? close() : void send(item)
                      }
                    >
                      {choices?.multi && on && <span className="wit-tick">✓</span>}
                      {item}
                    </button>
                  </span>
                );
              })}
            </div>
            {choices?.multi && (
              <button
                type="button"
                className="wit-choices__send"
                disabled={picked.length === 0}
                onClick={() => void send(picked.join(", "))}
              >
                {picked.length ? `Send ${picked.length} selected` : "Select one or more"}
              </button>
            )}
          </div>
        )}

        <form className="wit-compose" onSubmit={onSubmit}>
          <label htmlFor="wit-input" className="sr-only">
            Your message
          </label>
          <textarea
            id="wit-input"
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            maxLength={2000}
            placeholder={choices ? "Or type your own answer…" : "Type your message…"}
          />
          <button type="submit" disabled={busy || !draft.trim()} aria-label="Send">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M5 12h13M13 6l6 6-6 6"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </form>
        <p className="wit-note">
          Wit is an AI assistant. Answers come from this website; the team follows up on every brief. See our{" "}
          <Link href="/privacy-policy" onClick={openCard}>
            Privacy Policy
          </Link>
          .
        </p>
      </section>
    </>
  );
}

/** Case studies and insights a reply links, as a row of cards under it. */
function ChatCards({ cards, fresh, onOpen }: { cards: ChatCard[]; fresh: boolean; onOpen: () => void }) {
  if (!cards.length) return null;
  return (
    <div className={`wit-cards${cards.length === 1 ? " is-single" : ""}${fresh ? " is-fresh" : ""}`}>
      {cards.map((card, i) => (
        <Link
          key={card.href}
          href={card.href}
          className="wit-card"
          onClick={onOpen}
          style={{ animationDelay: `${80 + i * 60}ms` }}
        >
          <span className="wit-card__media">
            {card.image && <img src={card.image.src} alt="" loading="lazy" decoding="async" />}
          </span>
          <span className="wit-card__body">
            <span className="wit-card__eyebrow">{card.eyebrow}</span>
            <span className="wit-card__title">{card.title}</span>
          </span>
          <svg className="wit-card__arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M7 17L17 7M9 7h8v8"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      ))}
    </div>
  );
}

/** Whether an element sits on a dark surface: its own or the nearest painted background, or media. */
function isDark(start: Element): boolean {
  for (let el: Element | null = start; el; el = el.parentElement) {
    if (el instanceof HTMLVideoElement || el instanceof HTMLImageElement || el instanceof HTMLCanvasElement)
      return true;
    const [r, g, b, a = 1] = (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) ?? []).map(Number);
    if (r === undefined || a < 0.5) continue;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
  }
  return false;
}

/** The service areas as a numbered panel under a reply that links the Services page; each row opens its section. */
function ChatServices({ services, fresh, onOpen }: { services: ChatService[]; fresh: boolean; onOpen: () => void }) {
  return (
    <div className={`wit-services${fresh ? " is-fresh" : ""}`}>
      <div className="wit-services__head">
        <span className="wit-card__eyebrow">Our services</span>
        <Link href={SERVICES_HREF} className="wit-services__all" onClick={onOpen}>
          View all
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M7 17L17 7M9 7h8v8"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      </div>
      <ol className="wit-services__list">
        {services.map((service, i) => (
          <li key={service.title} style={{ animationDelay: `${100 + i * 50}ms` }}>
            <Link
              href={`${SERVICES_HREF}#${serviceAnchor(service.title)}`}
              className="wit-services__row"
              onClick={onOpen}
            >
              <span className="wit-services__num">{service.number}</span>
              <span className="wit-services__text">
                <span className="wit-services__title">{service.title}</span>
                {service.tags.length > 0 && (
                  <span className="wit-services__tags">{service.tags.slice(0, 3).join(" · ")}</span>
                )}
              </span>
              <svg
                className="wit-services__arrow"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M5 12h13M13 6l6 6-6 6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
