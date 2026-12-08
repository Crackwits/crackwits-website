import {
  getAbout,
  getCaseStudy,
  getHome,
  getInsightsPage,
  getServicesPage,
  getSiteChrome,
  getWorkPage,
  type CaseStudyData,
  type Stat,
} from "@/lib/cms";

/**
 * What Wit may answer from: the site's own published content, read through the cached CMS loaders, so
 * an edit in the admin is what Wit knows once the cache refreshes. Case studies still marked "Needs
 * review" hold placeholder copy and figures, so only their name and category are included.
 *
 * Every section names the page it comes from, so Wit can link it.
 */

const line = (label: string, value: string | null | undefined): string => (value ? `${label}: ${value}\n` : "");
const join = (parts: (string | null | undefined)[], sep = " "): string => parts.filter(Boolean).join(sep);

const statText = (stat: Stat): string | null =>
  stat.value === null ? null : `${stat.value.toFixed(stat.decimals)}${stat.suffix} ${stat.label}`;

function caseStudyText(study: CaseStudyData): string {
  const stats = study.stats.map(statText).filter(Boolean);
  const sections = study.sections.map((section) => join([section.title.join(" "), ...section.body]));
  return [
    `### ${study.name} (/work/${study.slug})\n`,
    line("Industry", study.category),
    line("Summary", study.subtitle),
    line("Services", study.services.join(", ")),
    study.overview.length ? `${study.overview.join("\n")}\n` : "",
    stats.length ? `Results: ${stats.join("; ")}\n` : "",
    sections.length ? `${sections.join("\n")}\n` : "",
    line("Outcome", study.outcome),
  ].join("");
}

export async function getSiteKnowledge(): Promise<string> {
  const [chrome, home, about, servicesPage, work, insights] = await Promise.all([
    getSiteChrome(),
    getHome(),
    getAbout(),
    getServicesPage(),
    getWorkPage(),
    getInsightsPage(),
  ]);
  const studies = await Promise.all(work.brands.map((brand) => getCaseStudy(brand.slug)));
  const { settings } = chrome;

  const out: string[] = [];

  out.push(
    [
      "## Crackwits",
      line("Name", settings.legalName || settings.siteName),
      line("Founded", settings.foundedYear ? String(settings.foundedYear) : null),
      line("Locations", settings.locations),
      line("Contact email", settings.email),
      settings.socials.length ? `Social: ${settings.socials.map((s) => `${s.label} ${s.url}`).join(", ")}\n` : "",
    ].join(""),
  );

  out.push(
    [
      "## Home page (/)",
      line("Headline", home.heroDesktop.join(" ")),
      line(home.since.eyebrow, join([home.since.title, home.since.copy])),
      home.partners.items.length
        ? `${home.partners.heading}: ${home.partners.items.map((p) => p.name).join(", ")}\n`
        : "",
      home.testimonials.items.length
        ? `Client feedback:\n${home.testimonials.items.map((t) => `- "${t.quote}" (${join([t.name, t.role], ", ")})`).join("\n")}\n`
        : "",
    ].join(""),
  );

  out.push(
    [
      "## Services (/services)",
      ...servicesPage.services.map(
        (s) => `- ${s.title}: ${s.description}${s.tags.length ? ` (includes ${s.tags.join(", ")})` : ""}`,
      ),
      servicesPage.industries.length
        ? `${servicesPage.industriesHeading}: ${servicesPage.industries.map((i) => i.name).join(", ")}`
        : "",
      "To brief the team, visitors can use this chat or the form at /briefus.",
    ].join("\n"),
  );

  out.push(
    [
      "## About (/about)",
      line("Title", about.titleLines.join(" ")),
      line(about.storyEyebrow, join([...about.storyLines, ...about.storySupportLines])),
      about.stats.length
        ? `${about.statsHeading}: ${about.stats.map((s) => `${s.value}${s.suffix} ${s.label}`).join("; ")}\n`
        : "",
      about.approach.cards.length
        ? `${about.approach.headingLines.join(" ")}:\n${about.approach.cards.map((c) => `- ${c.titleLines.join(" ")}: ${c.description}`).join("\n")}\n`
        : "",
      about.leadTeam.leads.length
        ? `Leadership: ${about.leadTeam.leads.map((l) => `${l.name} (${l.role})`).join(", ")}\n`
        : "",
      line(about.commitment.eyebrow, join([about.commitment.text, about.commitment.support])),
    ].join(""),
  );

  const published = studies.filter((s): s is CaseStudyData => Boolean(s) && !s?.draft);
  const drafts = studies.filter((s): s is CaseStudyData => Boolean(s?.draft));
  out.push(
    [
      "## Work and case studies (/work)",
      ...published.map(caseStudyText),
      drafts.length
        ? `Other clients (their case studies are still being written, so give no details or figures, and do not link them): ${drafts.map((d) => `${d.name} (${d.category})`).join(", ")}`
        : "",
    ].join("\n"),
  );

  if (insights.items.length) {
    out.push(
      [
        "## Insights (/insights)",
        ...insights.items.map((i) => `- ${i.title} (${i.href})${i.category ? ` [${i.category}]` : ""}: ${i.excerpt}`),
      ].join("\n"),
    );
  }

  out.push("## Legal\nPrivacy policy: /privacy-policy. Terms and conditions: /terms-and-conditions.");

  return out.join("\n\n");
}
