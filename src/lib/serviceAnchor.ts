/** The in-page anchor of a service section on /services ("Brand Identity & Campaigns" → "brand-identity-and-campaigns"). */
export const serviceAnchor = (title: string): string =>
  title
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
