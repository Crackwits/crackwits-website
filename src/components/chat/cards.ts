/** A page Wit can show as a card in the chat: a case study or an insight. */
export type ChatCard = {
  href: string;
  title: string;
  eyebrow: string;
  image: { src: string; alt: string } | null;
};

/** Links in a reply that point at a card, in order and without repeats ("/work/rawbank", …). */
export function cardLinks(markdown: string, cards: Map<string, ChatCard>): ChatCard[] {
  const seen = new Set<string>();
  const out: ChatCard[] = [];
  for (const [, href] of markdown.matchAll(/\]\((\/(?:work|insights)\/[^)\s#?]+)/g)) {
    const card = cards.get(href);
    if (card && !seen.has(href)) {
      seen.add(href);
      out.push(card);
    }
  }
  return out;
}

/** The service areas, shown as a panel when a reply links the Services page. */
export type ChatService = { number: string; title: string; tags: string[] };

export const SERVICES_HREF = "/services";

/** Whether a reply links the Services page. */
export const linksServices = (markdown: string): boolean => /\]\(\/services\/?\)/.test(markdown);
