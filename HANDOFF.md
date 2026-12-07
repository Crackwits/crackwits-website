# Developer handoff: Crackwits website

Read [`README.md`](README.md) first (setup, environment, deployment, backups), then
[`DEPLOYMENT-CHECKLIST.md`](DEPLOYMENT-CHECKLIST.md). This file covers how the front end is built and the motion effects.

## At a glance

|                |                                                                                                    |
| -------------- | -------------------------------------------------------------------------------------------------- |
| Stack          | Next.js 15 (App Router) · React 19 · TypeScript · Payload CMS 3 · PostgreSQL                       |
| Content        | All edited in the admin at `/admin`; pages read it via `src/lib/cms/` loaders                      |
| Rendering      | Prerendered pages with tag-based on-demand revalidation (no rebuild for content changes)           |
| Styling        | Hand-written CSS in `src/app/(frontend)/` (no Tailwind)                                            |
| Node           | 24 (`.nvmrc`)                                                                                      |
| Deploy         | Dokploy (Docker) + Postgres (Neon or Dokploy), see README                                          |
| Backend extras | `/api/brief` contact endpoint (stored in the CMS, emailed via SMTP, Turnstile/honeypot/rate limit) |

The previous static export (content hardcoded in `src/content/`, contact form via `mailto:`) no longer exists; the old
content files live on as seed data in `src/seed/legacy/`.

## How the front end is organised

```
src/app/(frontend)/         routes: one folder per page; work/[slug], insights/[slug]; layout, sitemap, error, not-found
src/app/(frontend)/site.css ORIGINAL stylesheet, minified, kept verbatim: do not edit
src/app/(frontend)/case-study.css  case-study additions (brand board, mockups, banner)
src/app/(frontend)/motion.css      all later refinements and animations (sections 1–16, listed at the top)
src/app/(frontend)/article.css     insight article pages and the Insights card date/excerpt
src/components/pages/       page bodies (Home, Work, Services, About, Insights, InsightArticle, …)
src/components/case-study/  case-study template, brand board, code-built mockups
src/components/             header/menu, footer, page transition, reveal helpers, CmsImage
src/lib/cms/                loaders + view-model types: the only place that talks to Payload
```

Page components are client components that receive plain data as props. The shared header, menu and footer read the CMS
through `SiteChromeProvider` (`src/components/SiteChrome.tsx`), filled in `src/app/(frontend)/layout.tsx`.

**Rule of thumb for styling:** never edit `site.css`. Override it in `motion.css` (or `case-study.css` / `article.css`)
with a selector at least as specific, and add a short comment saying why. Several original rules use `!important`;
where they block an animation, animate `translate`, `scale` or `clip-path`, which those rules don't touch
(see motion.css §11 and §12).

**Images:** CMS images use `CmsImage` (`next/image`) where the CSS gives the image a fixed box. Logos, GIFs, SVGs and a
few CSS-sized images are plain `<img>` on purpose.

**Do not** add a `loading.tsx` to routes that call `notFound()`: it makes unknown URLs return 200 instead of 404, and it
caused a hydration race with the global heading animation.

## Motion and interaction (where to find each effect)

| Effect                                   | Where                                             |
| ---------------------------------------- | ------------------------------------------------- |
| Hello loader (first visit only)          | `HomePage.tsx`, `lib/siteSession.ts`              |
| Page-change curtain                      | `components/PageTransition.tsx`, motion.css §4    |
| Word-by-word heading reveal (sitewide)   | `components/HeadingWordReveal.tsx`, motion.css §5 |
| Section fade-ups                         | `components/RevealOnScroll.tsx`, motion.css §3    |
| Dark ↔ light colour change (Home, About) | `lib/themeLine.ts`, motion.css §15                |
| Work card hover image                    | `WorkPage.tsx`, motion.css §16                    |
| Opening a case study from a card         | `lib/viewTransitionNav.ts`, motion.css §16        |
| About approach circles                   | `AboutPage.tsx` (`CIRCLE_PATHS`), motion.css §9   |
| Partner logo marquee                     | `HomePage.tsx`, motion.css §10                    |

Every effect respects `prefers-reduced-motion`.

`HeadingWordReveal` rewrites heading text nodes in the browser. Headings React renders must not be re-keyed or
conditionally swapped after mount, or React and the animation will fight over the text.

## Open items

1. **Draft case studies:** 24 of 25 carry the "Draft content (needs review)" flag. See `REVIEW.md` for what is sourced
   and what is assumed. AI placeholder images (generated in Figma AI, Crackwits file `uCyDJja7CGZS1ENdrfda9T`) must be
   replaced with real imagery before the drafts go live.
2. **Social links** are `#` placeholders: set them in **Settings → Site settings**.
3. **Font licence:** URW Geometric (`public/fonts/`) is commercial; confirm the web licence covers the production domain.
4. **Creative Output** has no date; the other three insights use their Medium publication dates.
5. **Docker image not built yet:** the production build and the standalone server were tested outside Docker (pages,
   security headers, form endpoint, login rate limit), but the `Dockerfile` itself has never been built because no
   working Docker engine was available. The first migration was tested on an empty database; the three later ones were
   not re-tested from empty, so run `npm run migrate` against the new production database before the first deploy and
   read its output.
6. **Contrast / target size:** a few muted greys and the filter buttons are below WCAG AA; changing them changes the design.

## Before every release

- `npm run lint && npm run typecheck && npm run format:check && npm run build` pass.
- If the content model changed: a migration is generated and committed (`npm run migrate:create <name>`).
- Check Home, Work, one case study, Services, About, Insights + one article and Contact at 375, 768, 1280 and 1920 px.
- Click through a Work card, a homepage Selected Work card and a More Work card to check the case-study opening.
