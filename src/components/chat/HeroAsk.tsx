"use client";

import { useEffect, useState, type FormEvent } from "react";

import { askWit } from "./events";

const DEFAULT_EXAMPLES = [
  "A new website for my restaurant",
  "A rebrand for our fintech startup",
  "A launch campaign for a new product",
  "Social media for a fashion label",
];
const DEFAULT_PROMPTS = ["I need a new website", "Rebrand my company", "Launch a campaign", "Show me your work"];

type HeroAskProps = {
  /** dark on the home hero, light on white pages. */
  tone?: "dark" | "light";
  /** Example briefs the placeholder cycles through. */
  examples?: string[];
  /** Tappable starting messages under the field. */
  prompts?: string[];
  className?: string;
};

/**
 * The "Ask Wit" bar. Whatever the visitor types (or the prompt they tap) opens the site chat with that
 * message already sent. Rendered only when the chat is enabled (ANTHROPIC_API_KEY set).
 */
export function HeroAsk({
  tone = "dark",
  examples = DEFAULT_EXAMPLES,
  prompts = DEFAULT_PROMPTS,
  className = "",
}: HeroAskProps) {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [hint, setHint] = useState(0);

  // Cycle the placeholder through example briefs while the field is empty and idle.
  useEffect(() => {
    if (value || focused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setHint((h) => (h + 1) % examples.length), 3200);
    return () => window.clearInterval(timer);
  }, [value, focused, examples.length]);

  function ask(message: string) {
    const trimmed = message.trim();
    if (!trimmed) return;
    askWit(trimmed);
    setValue("");
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    ask(value);
  }

  return (
    <form
      className={`wit-ask wit-ask--${tone} ${className}`.trim()}
      onSubmit={onSubmit}
      aria-label="Ask Wit, the Crackwits assistant"
    >
      <div className="wit-ask__field">
        <label htmlFor={`wit-ask-${tone}`} className="sr-only">
          Tell us what you&apos;re building
        </label>
        <div className="wit-ask__input">
          <input
            id={`wit-ask-${tone}`}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            maxLength={500}
            autoComplete="off"
          />
          {!value && (
            <span className="wit-ask__hint" aria-hidden="true">
              {focused ? (
                "Tell us what you're building…"
              ) : (
                <span key={hint} className="wit-ask__hint-in">
                  {examples[hint % examples.length]}…
                </span>
              )}
            </span>
          )}
        </div>
        <button type="submit" className="wit-ask__submit" aria-label="Ask Wit">
          <span>Ask Wit</span>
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
      </div>
      <div className="wit-ask__prompts">
        {prompts.map((prompt) => (
          <button key={prompt} type="button" onClick={() => ask(prompt)}>
            {prompt}
          </button>
        ))}
      </div>
    </form>
  );
}
