/**
 * While the page scrolls, SmoothScroll adds `is-scrolling` to <html>, and the page sections ignore the
 * pointer (no hover effects mid-scroll). That also hides them from document.elementsFromPoint, so code
 * that looks at what sits under a point skips the scroll and looks again on SCROLL_IDLE_EVENT, sent on
 * window when scrolling stops.
 */
export const SCROLL_IDLE_EVENT = "crackwits:scroll-idle";

export const isScrolling = (): boolean => document.documentElement.classList.contains("is-scrolling");
