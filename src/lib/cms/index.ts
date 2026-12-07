import { unstable_cache } from "next/cache";
import { draftMode } from "next/headers";
import { notFound } from "next/navigation";
import { getPayload } from "payload";
import config from "@payload-config";

import { CMS_TAG } from "@/hooks/revalidate";
import type { CaseStudy, Insight, Page } from "@/payload-types";

import { countWords, lexicalToNodes, readingMinutes } from "./lexical";
import { toImg, toImgs, toSrc } from "./media";
import type {
  AboutData,
  ArticleBlock,
  BriefFormData,
  CaseMedia,
  CaseStudyData,
  Category,
  Figure,
  HomeData,
  InsightDetail,
  InsightItem,
  InsightsPageData,
  LegalDocument,
  Meta,
  PageData,
  ServiceItem,
  ServicesPageData,
  SiteChrome,
  TeamMemberItem,
  WorkCard,
  WorkPageData,
} from "./types";

export type * from "./types";

type Rows = { text: string }[] | null | undefined;
const texts = (rows: Rows): string[] => (rows ?? []).map((row) => row.text);
const populated = <T extends object>(value: number | T | null | undefined): T | null =>
  value && typeof value === "object" ? value : null;

type MetaSource =
  { title?: string | null; description?: string | null; image?: Parameters<typeof toImg>[0] } | null | undefined;
const toMeta = (meta: MetaSource): Meta => ({
  title: meta?.title ?? null,
  description: meta?.description ?? null,
  image: toImg(meta?.image),
});

/**
 * Cached results outlive deployments, so an entry written by older code can lack fields the current code
 * expects. Bump this whenever a loader's output shape changes (new or renamed fields in the view-models).
 */
const CACHE_VERSION = "v2";

/**
 * Safety net for the on-demand refresh. Pages are prerendered into the Docker image at build time and
 * refreshed pages live in the container's own filesystem, so a container that is recreated without a
 * rebuild (server reboot, restart from the hosting panel) starts again from build-time content. This
 * makes every page check the database again at most this many seconds later.
 */
const FALLBACK_REVALIDATE_SECONDS = 300;

/**
 * Runs a CMS query. Published content is cached under the given tags and
 * refreshed on demand by the Payload `afterChange` hooks; with Draft Mode on
 * (admin preview) the query bypasses the cache and returns drafts.
 */
async function run<T>(key: string, tags: string[], query: (draft: boolean) => Promise<T>): Promise<T> {
  const { isEnabled } = await draftMode();
  if (isEnabled) return query(true);
  return unstable_cache(() => query(false), ["cms", CACHE_VERSION, key], {
    tags: [CMS_TAG, ...tags],
    revalidate: FALLBACK_REVALIDATE_SECONDS,
  })();
}

const client = () => getPayload({ config });

/* ---------------------------------------------------------------- chrome */

const loadSiteChrome = (): Promise<SiteChrome> =>
  run("chrome", ["global-site-settings", "global-header", "global-footer"], async () => {
    const payload = await client();
    const [settings, header, footer] = await Promise.all([
      payload.findGlobal({ slug: "site-settings", depth: 2 }),
      payload.findGlobal({ slug: "header", depth: 2 }),
      payload.findGlobal({ slug: "footer", depth: 2 }),
    ]);
    return {
      settings: {
        siteName: settings.siteName,
        email: settings.contactEmail,
        locations: settings.locations,
        socials: (settings.socialLinks ?? []).flatMap((link) => {
          const icon = toImg(link.icon);
          return icon ? [{ label: link.label, url: link.url, icon }] : [];
        }),
        foundedYear: settings.foundedYear,
        legalName: settings.legalName,
        notFound: {
          headingLines: texts(settings.notFound?.headingLines),
          links: texts(settings.notFound?.links),
        },
      },
      header: {
        logo: toImg(header.logo),
        emblem: toImg(header.emblem),
        ctaLabel: header.ctaLabel,
        ctaHref: header.ctaHref,
        nav: (header.navItems ?? []).map(({ label, href }) => ({ label, href })),
      },
      footer: {
        ctaLine1: footer.ctaLine1,
        ctaLine2: footer.ctaLine2,
        wordmark: toImg(footer.wordmark),
        tagline: footer.tagline,
        legalLinks: (footer.legalLinks ?? []).map(({ label, href }) => ({ label, href })),
        menuLegalLinks: (footer.menuLegalLinks ?? []).map(({ label, href }) => ({ label, href })),
      },
    };
  });

type SiteDefaults = { siteName: string; title: string; description: string; image: Meta["image"] };

const loadSiteDefaults = (): Promise<{
  siteName: string;
  title: string;
  description: string;
  image: Meta["image"];
}> =>
  run("site-defaults", ["global-site-settings"], async () => {
    const settings = await (await client()).findGlobal({ slug: "site-settings", depth: 1 });
    return {
      siteName: settings.siteName,
      title: settings.defaultTitle,
      description: settings.defaultDescription,
      image: toImg(settings.defaultOgImage),
    };
  });

/**
 * What the layout renders when the CMS cannot be reached. The page itself still fails (and shows
 * the branded error page) if its own content is missing, but the header, menu and footer never take
 * the whole site down. Failures are not cached, so the next request tries the database again.
 */
const EMPTY_CHROME: SiteChrome = {
  settings: {
    siteName: "Crackwits",
    email: "",
    locations: "",
    socials: [],
    foundedYear: new Date().getFullYear(),
    legalName: "",
    notFound: { headingLines: ["This page took", "a different direction."], links: ["Home", "Work", "Contact"] },
  },
  header: { logo: null, emblem: null, ctaLabel: "", ctaHref: "/briefus", nav: [] },
  footer: { ctaLine1: "", ctaLine2: "", wordmark: null, tagline: "", legalLinks: [], menuLegalLinks: [] },
};

const FALLBACK_DEFAULTS: SiteDefaults = { siteName: "Crackwits", title: "Crackwits", description: "", image: null };

export const getSiteChrome = (): Promise<SiteChrome> =>
  loadSiteChrome().catch((error: unknown) => {
    console.error("CMS unreachable: rendering with empty site chrome.", error instanceof Error ? error.message : error);
    return EMPTY_CHROME;
  });

export const getSiteDefaults = (): Promise<SiteDefaults> =>
  loadSiteDefaults().catch((error: unknown) => {
    console.error("CMS unreachable: using fallback metadata.", error instanceof Error ? error.message : error);
    return FALLBACK_DEFAULTS;
  });

/* ------------------------------------------------------------- case studies */

const toCard = (study: CaseStudy): WorkCard => ({
  slug: study.slug,
  name: study.name,
  category: study.category as Category,
  thumbnail: toImg(study.thumbnail),
  hover: toImg(study.hoverImage),
});

const withAlt = (image: ReturnType<typeof toImg>, alt?: string | null): ReturnType<typeof toImg> =>
  image && alt ? { ...image, alt } : image;

const toCaseMedia = (block: NonNullable<NonNullable<CaseStudy["sections"]>[number]["media"]>[number]): CaseMedia => {
  switch (block.blockType) {
    case "browser":
      return {
        kind: "browser",
        image: withAlt(toImg(block.image), block.alt),
        url: block.url,
        nav: texts(block.nav),
        headline: block.headline,
        cta: block.cta,
        ai: Boolean(block.ai),
      };
    case "phone":
      return {
        kind: "phone",
        image: withAlt(toImg(block.image), block.alt),
        handle: block.handle,
        caption: block.caption,
        ai: Boolean(block.ai),
      };
    case "poster":
      return { kind: "poster", alt: block.alt, line: block.line };
    default:
      return { kind: "image", image: withAlt(toImg(block.image), block.alt), ai: Boolean(block.ai) };
  }
};

const toCaseStudy = (study: CaseStudy): CaseStudyData => {
  const board = study.brandBoard;
  const tokens = board?.tokens;
  return {
    slug: study.slug,
    name: study.name,
    category: study.category as Category,
    subtitle: study.subtitle,
    thumbnail: toImg(study.thumbnail),
    cover: { image: toImg(study.cover?.image), ai: Boolean(study.cover?.ai) },
    overview: texts(study.overview),
    services: texts(study.services),
    stats: (study.stats ?? []).map((stat) => ({
      value: stat.value ?? null,
      decimals: stat.decimals ?? 0,
      suffix: stat.suffix ?? "",
      label: stat.label,
    })),
    brandBoard:
      board?.kind === "image" || !tokens
        ? { kind: "image", image: toImg(board?.image) }
        : {
            kind: "tokens",
            tokens: {
              wordmark: tokens.wordmark,
              typeface: tokens.typeface,
              palette: (tokens.palette ?? []).map(({ name, hex }) => ({ name, hex })),
              line: tokens.line,
              pattern: tokens.pattern,
              voice: texts(tokens.voice),
            },
            images: toImgs(tokens.images),
          },
    sections: (study.sections ?? []).map((section) => ({
      layout: section.layout,
      title: [section.titleLine1, section.titleLine2],
      body: texts(section.body),
      media: (section.media ?? []).map(toCaseMedia),
    })),
    outcome: study.outcome,
    more: (study.more ?? []).flatMap((entry) => {
      const related = populated(entry);
      return related ? [toCard(related)] : [];
    }),
    draft: Boolean(study.needsReview),
    review: texts(study.reviewNotes),
    meta: toMeta(study.meta),
  };
};

export const getCaseStudy = (slug: string): Promise<CaseStudyData | null> =>
  run(`case-study:${slug}`, ["case-studies"], async (draft) => {
    const result = await (
      await client()
    ).find({
      collection: "case-studies",
      where: { slug: { equals: slug } },
      depth: 2,
      limit: 1,
      draft,
      overrideAccess: draft,
      pagination: false,
    });
    const doc = result.docs[0];
    return doc ? toCaseStudy(doc) : null;
  });

export const requireCaseStudy = async (slug: string): Promise<CaseStudyData> => {
  const study = await getCaseStudy(slug);
  if (!study) notFound();
  return study;
};

const getWorkCards = (): Promise<WorkCard[]> =>
  run("work-cards", ["case-studies"], async () => {
    const result = await (
      await client()
    ).find({
      collection: "case-studies",
      depth: 1,
      limit: 200,
      sort: "order",
      pagination: false,
      select: { name: true, slug: true, category: true, thumbnail: true, hoverImage: true },
    });
    return result.docs.map((doc) => toCard(doc as CaseStudy));
  });

/** Published slugs for `generateStaticParams`, which runs outside a request (no Draft Mode). */
const publishedSlugs = (collection: "case-studies" | "pages" | "insights", key: string): Promise<string[]> =>
  unstable_cache(
    async () => {
      const result = await (
        await client()
      ).find({ collection, depth: 0, limit: 500, pagination: false, select: { slug: true } });
      return result.docs.flatMap((doc) => (doc.slug ? [doc.slug] : []));
    },
    ["cms", CACHE_VERSION, key],
    { tags: [CMS_TAG, collection] },
  )();

export const getCaseStudySlugs = (): Promise<string[]> => publishedSlugs("case-studies", "case-study-slugs");

/* ------------------------------------------------------------------- home */

const toServices = (
  docs: { title: string; description: string; tags?: Rows; video: Parameters<typeof toSrc>[0] }[],
): ServiceItem[] =>
  docs.map((doc, index) => ({
    number: String(index + 1).padStart(2, "0"),
    title: doc.title,
    description: doc.description,
    tags: texts(doc.tags),
    video: toSrc(doc.video),
  }));

const getServiceItems = (): Promise<ServiceItem[]> =>
  run("services", ["services"], async () => {
    const result = await (
      await client()
    ).find({ collection: "services", depth: 1, limit: 50, sort: "order", pagination: false });
    return toServices(result.docs);
  });

export const getHome = (): Promise<HomeData> =>
  run("home", ["global-home", "case-studies", "services", "partners", "testimonials"], async () => {
    const payload = await client();
    const [home, services, partners, testimonials] = await Promise.all([
      payload.findGlobal({ slug: "home", depth: 3 }),
      getServiceItems(),
      payload.find({ collection: "partners", depth: 1, limit: 100, sort: "order", pagination: false }),
      payload.find({ collection: "testimonials", limit: 50, sort: "order", pagination: false }),
    ]);
    return {
      greetings: texts(home.loaderGreetings),
      heroDesktop: texts(home.heroLinesDesktop),
      heroMobile: texts(home.heroLinesMobile),
      showreel: toSrc(home.showreel),
      since: { eyebrow: home.since.eyebrow, title: home.since.title, copy: home.since.copy },
      selectedWork: {
        eyebrow: home.selectedWork.eyebrow,
        titleLines: texts(home.selectedWork.titleLines),
        items: (home.selectedWork.items ?? []).flatMap((item) => {
          const study = populated(item.caseStudy);
          if (!study) return [];
          return [
            {
              slug: study.slug,
              name: item.label || study.name,
              category: study.category as Category,
              image: toImg(item.image),
              hover: toImg(item.hoverImage),
              defaultImageClass: Boolean(item.defaultImageClass),
            },
          ];
        }),
      },
      services: { eyebrow: home.services.eyebrow, headingLines: texts(home.services.headingLines), items: services },
      partners: {
        eyebrow: home.partners.eyebrow,
        heading: home.partners.heading,
        items: partners.docs.map((doc) => ({
          name: doc.name,
          logo: toSrc(doc.logo),
          width: doc.width,
          height: doc.height,
        })),
      },
      testimonials: {
        eyebrow: home.testimonials.eyebrow,
        headingLines: texts(home.testimonials.headingLines),
        items: testimonials.docs.map(({ quote, name, role }) => ({ quote, name, role })),
      },
      meta: toMeta(home.meta),
    };
  });

/* ------------------------------------------------------------------- work */

export const getWorkPage = (): Promise<WorkPageData> =>
  run("work-page", ["global-work-page", "case-studies"], async () => {
    const payload = await client();
    const [page, brands] = await Promise.all([payload.findGlobal({ slug: "work-page", depth: 1 }), getWorkCards()]);
    return { titleLines: texts(page.titleLines), filters: texts(page.filters), brands, meta: toMeta(page.meta) };
  });

/* ------------------------------------------------------------------ about */

const toMember = (doc: {
  name: string;
  role: string;
  nickname?: string | null;
  photo: Parameters<typeof toImg>[0];
}): TeamMemberItem => ({
  name: doc.name,
  role: doc.role,
  nickname: doc.nickname ?? "",
  photo: toImg(doc.photo),
});

export const getAbout = (): Promise<AboutData> =>
  run("about", ["global-about", "team-members"], async () => {
    const payload = await client();
    const [about, members] = await Promise.all([
      payload.findGlobal({ slug: "about", depth: 2 }),
      payload.find({ collection: "team-members", depth: 1, limit: 100, sort: "order", pagination: false }),
    ]);
    return {
      titleLines: texts(about.titleLines),
      teamImageDesktop: toImg(about.teamImageDesktop),
      teamImageMobile: toImg(about.teamImageMobile),
      teamImageAlt: about.teamImageAlt,
      storyEyebrow: about.storyEyebrow,
      storyLines: texts(about.storyLines),
      storySupportLines: texts(about.storySupportLines),
      carousel: toImgs(about.carousel),
      statsHeading: about.statsHeading,
      stats: (about.stats ?? []).map((stat) => ({ value: stat.value, suffix: stat.suffix ?? "", label: stat.label })),
      approach: {
        eyebrow: about.approach.eyebrow,
        headingLines: texts(about.approach.headingLines),
        cards: (about.approach.cards ?? []).map((card) => ({
          titleLines: texts(card.titleLines),
          description: card.description,
        })),
      },
      leadTeam: {
        eyebrow: about.leadTeam.eyebrow,
        headingLines: texts(about.leadTeam.headingLines),
        tableColumns: texts(about.leadTeam.tableColumns),
        leads: members.docs.filter((doc) => doc.group === "lead").map(toMember),
      },
      team: members.docs.filter((doc) => doc.group === "team").map(toMember),
      commitment: {
        eyebrow: about.commitment.eyebrow,
        text: about.commitment.text,
        desktopLines: texts(about.commitment.desktopLines),
        mobileLines: texts(about.commitment.mobileLines),
        support: about.commitment.support,
        ctaLabel: about.commitment.ctaLabel,
        ctaHref: about.commitment.ctaHref,
        image: toImg(about.commitment.image),
      },
      meta: toMeta(about.meta),
    };
  });

/* --------------------------------------------------------------- services */

export const getServicesPage = (): Promise<ServicesPageData> =>
  run("services-page", ["global-services-page", "services", "industries"], async () => {
    const payload = await client();
    const [page, services, industries] = await Promise.all([
      payload.findGlobal({ slug: "services-page", depth: 1 }),
      getServiceItems(),
      payload.find({ collection: "industries", depth: 1, limit: 50, sort: "order", pagination: false }),
    ]);
    return {
      titleLines: texts(page.titleLines),
      industriesHeading: page.industriesHeading,
      services,
      industries: industries.docs.map((doc) => ({ name: doc.name, image: toImg(doc.image) })),
      meta: toMeta(page.meta),
    };
  });

/* --------------------------------------------------------------- insights */

const toInsight = (doc: Insight): InsightItem => ({
  slug: doc.slug ?? "",
  title: doc.title,
  category: doc.category,
  image: toImg(doc.image),
  href: `/insights/${doc.slug ?? ""}`,
  date: doc.publishedDate ?? null,
  excerpt: doc.excerpt ?? "",
});

export const getInsightsPage = (): Promise<InsightsPageData> =>
  run("insights-page", ["global-insights-page", "insights"], async (draft) => {
    const payload = await client();
    const [page, items] = await Promise.all([
      payload.findGlobal({ slug: "insights-page", depth: 1 }),
      payload.find({
        collection: "insights",
        depth: 1,
        limit: 100,
        sort: "order",
        pagination: false,
        draft,
        overrideAccess: draft,
      }),
    ]);
    return {
      titleLines: texts(page.titleLines),
      filters: texts(page.filters),
      cursorLabel: page.cursorLabel,
      items: items.docs.filter((doc) => doc.slug).map(toInsight),
      meta: toMeta(page.meta),
    };
  });

/* ------------------------------------------------------------------ brief */

export const getBriefForm = (): Promise<BriefFormData> =>
  run("brief-form", ["global-brief-form"], async () => {
    const form = await (await client()).findGlobal({ slug: "brief-form", depth: 1 });
    return {
      title: form.title,
      servicesHeading: form.servicesHeading,
      serviceOptions: texts(form.serviceOptions),
      contactHeading: form.contactHeading,
      countryCodes: texts(form.countryCodes),
      defaultCountryCode: form.defaultCountryCode,
      submitLabel: form.submitLabel,
      sentLabel: form.sentLabel,
      successMessage: form.successMessage,
      sendingMessage: form.sendingMessage ?? "Sending your brief…",
      thankYouTitle: form.thankYouTitle ?? "Thank you.",
      errorTitle: form.errorTitle ?? "Something went wrong.",
      sendAnotherLabel: form.sendAnotherLabel ?? "Send another brief",
      meta: toMeta(form.meta),
    };
  });

/* ------------------------------------------------------------------ legal */

export const getLegalPage = (slug: string): Promise<LegalDocument | null> =>
  run(`legal:${slug}`, ["legal-pages"], async () => {
    const result = await (
      await client()
    ).find({
      collection: "legal-pages",
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
      pagination: false,
    });
    const doc = result.docs[0];
    if (!doc) return null;
    return {
      slug: doc.slug,
      title: doc.title,
      updated: doc.updated ?? null,
      intro: doc.intro ?? null,
      sections: (doc.sections ?? []).map((section) => ({
        heading: section.heading,
        paragraphs: texts(section.paragraphs),
        bullets: texts(section.bullets),
        compactBullets: Boolean(section.compactBullets),
        subheading: section.subheading ?? null,
        subBullets: texts(section.subBullets),
        table: section.table?.columns?.length
          ? { columns: texts(section.table.columns), rows: (section.table.rows ?? []).map((row) => texts(row.cells)) }
          : null,
      })),
    };
  });

/* ------------------------------------------------------------------ pages */

type PageBlock = NonNullable<Page["layout"]>[number] | NonNullable<Insight["layout"]>[number];
type FigureSource =
  { image?: Parameters<typeof toImg>[0]; captions?: Rows; threeColumns?: boolean | null } | null | undefined;

const toFigure = (figure: FigureSource): Figure | null =>
  figure?.image
    ? { image: toImg(figure.image), captions: texts(figure.captions), threeColumns: Boolean(figure.threeColumns) }
    : null;

const toArticleBlock = (block: PageBlock): ArticleBlock | null => {
  switch (block.blockType) {
    case "articleHero":
      return {
        type: "hero",
        titleLines: texts(block.titleLines),
        figure: toFigure(block.figure) ?? { image: null, captions: [], threeColumns: false },
      };
    case "articleIntro":
      return { type: "intro", text: block.text };
    case "articleSection":
      return {
        type: "section",
        variant: block.variant,
        headingLines: texts(block.headingLines),
        paragraphs: texts(block.paragraphs),
        stories: (block.stories ?? []).map((story) => ({
          reverse: Boolean(story.reverse),
          heading: story.heading,
          paragraphs: texts(story.paragraphs),
          figure: toFigure(story.figure) ?? { image: null, captions: [], threeColumns: false },
        })),
        wideFigure: toFigure(block.wideFigure),
      };
    case "articleClosing":
      return {
        type: "closing",
        headingLines: texts(block.headingLines),
        text: block.text,
        caption: block.caption ?? null,
      };
    case "moreInsights":
      return {
        type: "moreInsights",
        heading: block.heading,
        items: (block.items ?? []).flatMap((item) => {
          const insight = populated(item);
          return insight ? [toInsight(insight)] : [];
        }),
      };
    default:
      return null;
  }
};

export const getPage = (slug: string): Promise<PageData | null> =>
  run(`page:${slug}`, ["pages", "insights"], async (draft) => {
    const result = await (
      await client()
    ).find({
      collection: "pages",
      where: { slug: { equals: slug } },
      depth: 3,
      limit: 1,
      draft,
      overrideAccess: draft,
      pagination: false,
    });
    const doc = result.docs[0];
    if (!doc) return null;
    return {
      slug: doc.slug,
      title: doc.title,
      blocks: (doc.layout ?? []).flatMap((block) => {
        const mapped = toArticleBlock(block);
        return mapped ? [mapped] : [];
      }),
      meta: toMeta(doc.meta),
    };
  });

export const getPageSlugs = (): Promise<string[]> => publishedSlugs("pages", "page-slugs");

export const getInsightSlugs = (): Promise<string[]> => publishedSlugs("insights", "insight-slugs");

/** One insight's detail page: a written article, or the Pages layout it points at. */
export const getInsight = (slug: string): Promise<InsightDetail | null> =>
  run(`insight:${slug}`, ["insights", "pages"], async (draft) => {
    const result = await (
      await client()
    ).find({
      collection: "insights",
      where: { slug: { equals: slug } },
      depth: 3,
      limit: 1,
      draft,
      overrideAccess: draft,
      pagination: false,
    });
    const doc = result.docs[0];
    if (!doc?.slug) return null;

    // An insight is either a written article (rich-text body) or an editorial layout built from blocks.
    if (doc.layout?.length) {
      const blocks = doc.layout.flatMap((block) => {
        const mapped = toArticleBlock(block);
        return mapped ? [mapped] : [];
      });
      const meta = toMeta(doc.meta);
      return { kind: "page", page: { slug: doc.slug, title: doc.title, blocks, meta }, meta };
    }

    const body = lexicalToNodes(doc.body);
    const hero = toImg(doc.heroImage);
    return {
      kind: "article",
      article: {
        slug: doc.slug,
        title: doc.title,
        category: doc.category,
        date: doc.publishedDate ?? null,
        readingMinutes: readingMinutes(countWords(body)),
        excerpt: doc.excerpt ?? "",
        hero: hero ? { image: hero, caption: doc.heroCaption ?? "" } : null,
        body,
        originalUrl: doc.href ?? null,
        meta: toMeta(doc.meta),
      },
    };
  });

export type SitemapEntry = { path: string; updatedAt: string | null };

/** Every indexable URL that comes from the CMS. Case studies still marked "needs review" are noindex, so they are left out. */
export const getSitemapEntries = (): Promise<SitemapEntry[]> =>
  run("sitemap", ["case-studies", "pages", "legal-pages", "insights"], async () => {
    const payload = await client();
    const [insights, studies, pages, legal] = await Promise.all([
      payload.find({
        collection: "insights",
        depth: 0,
        limit: 200,
        pagination: false,
        select: { slug: true, updatedAt: true },
      }),
      payload.find({
        collection: "case-studies",
        depth: 0,
        limit: 500,
        pagination: false,
        select: { slug: true, needsReview: true, updatedAt: true },
      }),
      payload.find({
        collection: "pages",
        depth: 0,
        limit: 200,
        pagination: false,
        select: { slug: true, updatedAt: true },
      }),
      payload.find({
        collection: "legal-pages",
        depth: 0,
        limit: 50,
        pagination: false,
        select: { slug: true, updatedAt: true },
      }),
    ]);
    return [
      ...studies.docs
        .filter((doc) => !doc.needsReview)
        .map((doc) => ({ path: `/work/${doc.slug}`, updatedAt: doc.updatedAt })),
      ...pages.docs.map((doc) => ({ path: `/${doc.slug}`, updatedAt: doc.updatedAt })),
      ...insights.docs.flatMap((doc) =>
        doc.slug ? [{ path: `/insights/${doc.slug}`, updatedAt: doc.updatedAt }] : [],
      ),
      ...legal.docs.map((doc) => ({ path: `/${doc.slug}`, updatedAt: doc.updatedAt })),
    ];
  });
