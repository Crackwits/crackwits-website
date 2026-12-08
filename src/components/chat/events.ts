/** Dispatched on window to open the site chat and send a message: { detail: { message } }. */
export const ASK_EVENT = "crackwits:ask";

export function askWit(message: string): void {
  window.dispatchEvent(new CustomEvent(ASK_EVENT, { detail: { message } }));
}
