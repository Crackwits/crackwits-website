# Crackwits website

The Crackwits marketing site, driven by **Payload CMS 3** inside a **Next.js 15** app (App Router, TypeScript). Every
piece of content (case studies, team, services, insights, legal pages, menu, footer, page copy) is edited in the admin
panel at `/admin`; the public site reads it through Payload's Local API and updates within moments of publishing.

|           |                                                                               |
| --------- | ----------------------------------------------------------------------------- |
| Framework | Next.js 15.5 (React 19), TypeScript strict                                    |
| CMS       | Payload 3.94 (admin + REST API in the same app; GraphQL is off)               |
| Database  | PostgreSQL (Neon, Supabase, local, or Docker)                                 |
| Media     | Local disk in development, S3-compatible bucket (Cloudflare R2) in production |
| Styling   | The original hand-written CSS in `src/app/(frontend)/*.css` (no Tailwind)     |
| Node      | 24 (`.nvmrc`)                                                                 |

Related docs: [`HANDOFF.md`](HANDOFF.md) (how the front end is built and its motion effects),
[`DEPLOYMENT-CHECKLIST.md`](DEPLOYMENT-CHECKLIST.md) (everything to do by hand before going live),
[`REVIEW.md`](REVIEW.md) (open content questions on draft case studies).

---

## 1. Run it locally

You need Node 22+ (24 recommended), npm, and a PostgreSQL database you can write to.

```bash
npm install
cp .env.example .env        # then fill it in, see "Environment variables"
npm run dev                 # http://localhost:3000   (admin: /admin)
```

In development Payload creates and updates the tables for you (schema push), so there is nothing to migrate.

**Fill the database with the current site content (once):**

```bash
npm run seed
```

**Create your first admin user:** open `http://localhost:3000/admin`. On a database with no users it shows a
"create first user" screen; the first account is an `admin`. Add editors afterwards under **Users**
(roles: `admin` manages users and settings, `editor` manages content).
Passwords need at least 12 characters with three of: lowercase, uppercase, numbers, symbols.

> If port 3000 is taken, Next uses 3001. Admin login then fails the CSRF check unless that origin is allowed: set
> `NEXT_PUBLIC_SITE_URL=http://localhost:3001` or add `ALLOWED_ORIGINS=http://localhost:3001` to `.env`.

### With Docker instead

```bash
cp .env.example .env        # set PAYLOAD_SECRET and PREVIEW_SECRET (the database comes from compose)
docker compose up --build
docker compose exec app npm run seed      # first run only
```

Site and admin are on port 3000, Postgres on `localhost:5544`. Source is mounted, so edits hot-reload.

---

## 2. Environment variables

Defined and validated in [`src/lib/env.ts`](src/lib/env.ts). The app refuses to start (or build) with a readable error
if something required is missing or malformed. Copy [`.env.example`](.env.example); never commit `.env`.

| Variable                                                                                             | Required        | What it is                                                                                                                                                                                                         |
| ---------------------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_SITE_URL`                                                                               | yes             | Public origin, no trailing slash (`https://crackwits.com`). `https` is enforced in production (except `localhost`). Used for CORS/CSRF, canonical URLs, sitemap, previews.                                         |
| `PAYLOAD_SECRET`                                                                                     | yes             | 32+ random characters (`openssl rand -hex 32`). Signs admin sessions. Changing it logs everyone out.                                                                                                               |
| `PREVIEW_SECRET`                                                                                     | yes             | 16+ characters (`openssl rand -hex 24`). Protects the admin "Preview" links.                                                                                                                                       |
| `DATABASE_URI`                                                                                       | yes             | `postgresql://user:password@host:5432/db`. URL-encode special characters in the password (`@` → `%40`).                                                                                                            |
| `ALLOWED_ORIGINS`                                                                                    | no              | Extra origins allowed to use the API/admin, comma separated (e.g. a staging domain).                                                                                                                               |
| `NEXT_PUBLIC_HIDE_DRAFT_MARKERS`                                                                     | no              | `1` hides the "Draft" badge and "AI placeholder" tags on case studies.                                                                                                                                             |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL` | all or none     | S3-compatible storage for uploads (Cloudflare R2: region `auto`, endpoint `https://<account>.r2.cloudflarestorage.com`). Empty = local disk (`./media`). `S3_PUBLIC_URL` is where the bucket is served publicly.   |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`                                                   | all or none     | SMTP login used to send email: project briefs and admin password resets. Without it briefs are still stored and appear in the admin; locally the email is printed in the terminal instead.                         |
| `SMTP_FROM`                                                                                          | no              | Sender address. Defaults to `SMTP_USER` when that is an email address.                                                                                                                                             |
| `HR_EMAIL`, `HR_EMAIL1`                                                                              | no              | Who receives the project brief emails from `/briefus`: either or both, each one address or several separated by commas. With neither, the contact email in **Settings → Site settings** is used. The sender's own address is set as Reply-To.                       |
| `CLICKUP_EMAIL`, `CLICKUP_SUBJECT`                                                                   | no              | ClickUp "email to task" address (one or several, comma separated). Each new brief is also sent there as a separate plain-text email, BCC only, so ClickUp creates a task; the team email is unchanged. `CLICKUP_SUBJECT` is the task name prefix (default `CRACKWITS - Brief us - Website`), followed by the visitor's name. Chat follow-up rounds are not re-sent. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`                                             | both or neither | Cloudflare Turnstile on the contact form. **Leave both empty for local development**: the check is skipped (the honeypot and rate limit still apply). A production site (https URL) refuses to start without them. |
| `ANTHROPIC_API_KEY`                                                                                  | no              | Turns on Wit, the site chat (Claude API key). Empty = no chat launcher and no "Ask Wit" bars. Chat briefs are stored under **Content → Briefs** (source "Wit") and emailed like form briefs.                       |

Docker Compose (local development) additionally reads `POSTGRES_USER`, `POSTGRES_PASSWORD` and `POSTGRES_DB`.

Only `NEXT_PUBLIC_*` values reach the browser; both are public by design.

---

## 3. The seed script

`npm run seed` imports everything the site used to hardcode: all 25 case studies, team, partners, testimonials,
services, industries, legal pages, the four Insights (three Medium articles with their images, plus Creative Output),
the menu/footer/page copy, and about 240 media files from `public/`.

- It matches records by slug/title/filename and updates them, so it is safe to re-run **on a fresh database**.
- **Do not re-run it on a live site after editors have changed content**: it resets the seeded records to the original text.
- Optional: set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` to also create the first admin (otherwise use the admin screen).
- Source data: `src/seed/data.ts` (page copy) and `src/seed/legacy/` (case studies, legal text). The article text and
  images come from `src/seed/articles/` and `public/insights/`; `node scripts/import-medium-articles.mjs` rebuilds
  those from the saved Medium extracts in `src/seed/articles/raw/`.

---

## 4. Project structure

```
src/
  app/(frontend)/    public site: pages, layout, sitemap, error/not-found, /api/brief, CSS
  app/(payload)/     admin panel + REST API routes, admin theme (custom.scss)
  access/            access-control helpers (isAdmin, isStaff, publishedOrStaff, …)
  blocks/            reusable block definitions (article layout, case-study media)
  collections/       Payload collections: CaseStudies, Insights, Pages, Media, Users, simple.ts, …
  components/        React components: pages/, case-study/, admin/ (branding), shared header/footer
  fields/            small helpers for building Payload fields
  globals/           Payload globals: site settings, header, footer, page copy
  hooks/             Payload hooks: revalidation, password policy, image metadata stripping
  lib/cms/           loaders that read Payload and return plain view-models (types.ts)
  lib/env.ts         validated environment
  migrations/        database migrations (generated with `npm run migrate:create`, applied with `npm run migrate`)
  seed/              seed script, content data, imported articles
  utilities/         small pure helpers (SEO metadata, rate limit, dates, URLs)
  middleware.ts      per-IP rate limits on admin login / reset endpoints
  payload.config.ts  the Payload configuration
public/              images, videos, fonts served by the site
scripts/             backup, image optimiser, Medium importer, favicon generator
```

Data flow: **Payload (Postgres) → `src/lib/cms/index.ts` loaders → plain view-models → page components**.
Page components never see Payload types. Loaders cache results under tags; the hooks in `src/hooks/revalidate.ts`
refresh those tags (and the affected paths) whenever an editor publishes, so no rebuild is needed.

### Draft vs published, and preview

Case studies, insights and pages have drafts, autosave, version history and scheduled publishing. The public site shows
only published content. **Preview** and **Live Preview** in the admin open the page in Draft Mode (via
`/next/preview`, which needs a signed-in admin and `PREVIEW_SECRET`).

Case studies have a **"Draft content (needs review)"** checkbox. While ticked, the page shows the small "Draft" badge and
is hidden from search engines and the sitemap. Untick it once the copy and images are final.

---

## 5. Adding things

### New content type (a collection)

1. Create `src/collections/MyThing.ts` (copy a small one from `src/collections/simple.ts`). Give it explicit `access`
   (`read`, `create`, `update`, `delete`), an `admin.group`, and `hooks` that revalidate (`revalidateCollection`).
2. Register it in `collections: [...]` in `src/payload.config.ts`.
3. `npm run generate:types` (updates `src/payload-types.ts`) and `npm run generate:importmap`.
4. Add a view-model type in `src/lib/cms/types.ts` and a loader in `src/lib/cms/index.ts` (copy `getServicesPage` or `getInsight`).
   Whenever a loader's output shape changes (new or renamed fields), also bump `CACHE_VERSION` at the top of that file: cached
   results survive deployments, and old entries would otherwise be missing the new fields.
5. Render it in a page component under `src/components/pages/` and a route under `src/app/(frontend)/`.
6. **Create a migration** for production: `npm run migrate:create <name>`, review it, commit it (see "Database migrations").

### New page copy (a global) or new fields on an existing type

Same steps: edit `src/globals/index.ts` (or the collection), regenerate types, extend the loader/type, use it in the
component, and create a migration.

### New article

Admin → **Insights** → create one: title, category, slug, date, excerpt and card image. Then choose one of two forms in
the same entry:

- **Article tab**: a rich-text body (headings, paragraphs, quotes, lists, images with captions), an optional hero image
  and an optional "Read original" link. This is what the three Medium articles use.
- **Editorial layout tab**: a long, designed piece built from blocks (hero, intro, sections with captioned figures,
  closing, "more insights"). This is what **Creative Output** uses. When it has blocks it replaces the Article tab.

Either way the article appears on `/insights`, gets its own page at `/insights/<slug>` and a sitemap entry automatically.

### New standalone page

Admin → **Pages** (currently empty) → create a page from the same blocks. It is served at `/<slug>`. Use Insights, not
Pages, for anything that belongs in the Insights list.

### New case study

Admin → **Case studies** → create one. Set the sort order (the Work grid follows it), the thumbnail and hover image,
sections, brand board, and two "More Work" cards. Nothing in code changes.

---

## 6. Scripts

| Command                             | What it does                                                                            |
| ----------------------------------- | --------------------------------------------------------------------------------------- |
| `npm run dev`                       | Development server with hot reload                                                      |
| `npm run build` / `npm start`       | Production build / server (the build needs the env variables, not the database)         |
| `npm run seed`                      | Import the original content (see section 3)                                             |
| `npm run lint`, `lint:fix`          | ESLint (Next, React hooks, jsx-a11y, no `any`)                                          |
| `npm run format`, `format:check`    | Prettier                                                                                |
| `npm run typecheck`                 | `tsc --noEmit`                                                                          |
| `npm run knip`                      | Find unused files, exports and dependencies                                             |
| `npm run generate:types`            | Regenerate `src/payload-types.ts`                                                       |
| `npm run generate:importmap`        | Regenerate the admin component import map                                               |
| `npm run migrate:create <name>`     | Generate a database migration from the current config                                   |
| `npm run migrate`, `migrate:status` | Apply / list migrations by hand (the production server also applies pending ones on start) |
| `npm run images`                    | Convert large images in `public/` to WebP                                               |
| `scripts/backup.sh`                 | Database backup (see Backups)                                                           |

Run `npm run lint && npm run typecheck && npm run format:check && npm run build` before every release.

---

## 7. Deployment

> **Important:** pages are rendered when they are requested, not during `next build`, so the build does **not** need the
> database. The running site does: the tables and content must exist before the first visit (migrations and seed, part
> of the Dokploy steps below). The build still needs the environment variables, because it validates them and inlines the
> `NEXT_PUBLIC_*` values.

### Database migrations

Development uses schema push (Payload edits the tables for you). Production uses the migrations in `src/migrations/`. The
production server applies any pending ones **by itself** the first time it connects to the database after a deploy
(`prodMigrations` in `src/payload.config.ts`), so you only need to commit them. You can still apply them by hand with
`npm run migrate` (from your machine, against the production database). After changing collections, globals or fields:

```bash
npm run migrate:create add_something     # generates src/migrations/<timestamp>_add_something.ts
git add src/migrations                   # commit it with the code change
```

Never point `npm run migrate` at a database that was created by development schema push: Payload warns of data loss and
waits for an answer. Production always uses its own database. All four migrations were applied in order to an empty
production database without errors.

### Option A: Dokploy (recommended)

Dokploy builds the `Dockerfile` (target `runner`), runs the container, issues the HTTPS certificate (Traefik) and can
host the database.

1. **Database.** Create a PostgreSQL service in Dokploy (or use a managed one such as Neon) and deploy it. Use a
   **separate** database from development. The application uses the service's **internal** connection URL. To fill it
   from your machine (next step) give the service an **External Port** for the duration, use the external URL on your
   machine only, and remove the port again afterwards.
2. **Tables and content, once, from your machine.** Put the production values (`DATABASE_URI`, the `S3_*` variables,
   `NEXT_PUBLIC_SITE_URL`, both secrets, the Turnstile keys) in a file named `.env.production.local`. It is gitignored,
   is only read when `NODE_ENV=production`, and overrides `.env`, so your development setup stays untouched. Then:

   ```bash
   npm ci
   NODE_ENV=production npm run migrate && NODE_ENV=production npm run seed
   ```

   On Windows PowerShell: `$env:NODE_ENV = "production"; npm run migrate; if ($?) { npm run seed }; Remove-Item Env:NODE_ENV`.
   Delete `.env.production.local` afterwards (keep the values in a password manager): while it exists, a local
   `npm run build` would also use the production database.

   The seed uploads every image to the media storage that is configured **on the machine running it**. With the `S3_*`
   variables set they go to the bucket, where the server finds them. Without a bucket they land in `./media` on your own
   computer and the live site shows broken images, so set up the bucket first (or copy `./media` into the server's
   `/app/media` volume by hand). To create the first admin in the same run, also set `SEED_ADMIN_EMAIL` and
   `SEED_ADMIN_PASSWORD` (12+ characters) for that command only.

3. **Application** in Dokploy: Create Service -> Application -> Git provider -> this repository, branch `main`.
   Build type **Dockerfile**, Dockerfile path `Dockerfile`, docker context `.`. Leave the build target empty (the
   last stage, `runner`, is the default).
4. **Variables.** Add every variable from section 2 (see `.env.example`) in the **Environment** tab, once. Dokploy
   gives them to the running container and also writes them to a `.env` file for the build, which `next build` reads
   (it validates them and inlines the `NEXT_PUBLIC_*` values). Required: `NEXT_PUBLIC_SITE_URL=https://your-domain`,
   `PAYLOAD_SECRET`, `PREVIEW_SECRET`, `DATABASE_URI` (the internal URL of the Dokploy database) and, for a real https domain,
   `TURNSTILE_SECRET_KEY` plus `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. Leave Dokploy's "create environment file" option on
   (the default). Avoid `$` in values (pick passwords without it): the build file would treat `$NAME` as a reference.
5. **Domain.** Domains tab: your domain, container port **3000**, HTTPS on (Let's Encrypt).
6. **Storage.** Prefer an S3/R2 bucket (`S3_*`). Without it, add a volume mounted at `/app/media` so uploads survive
   redeploys.
7. Deploy, open `https://your-domain/admin` and create the first admin user.

Later releases: if the content model changed, commit the migration with the code and deploy; the server applies it on
start (never re-run the seed). If a migration fails the site cannot reach the database, so check the container logs
after such a deploy. Content edits never need a rebuild.
Turn on Dokploy's scheduled database backups (S3 destination), or use [`scripts/backup.sh`](scripts/backup.sh).

Content edits reach the site through on-demand revalidation of the cached CMS queries. As a safety net each cached
query also expires after 5 minutes (`FALLBACK_REVALIDATE_SECONDS` in `src/lib/cms/index.ts`).

The production build (with no reachable database) and the standalone server (`node server.js`, as the image runs it)
were tested outside Docker. The image itself is built by Dokploy; read its build log on the first deployment.

### Option B: any other host with Docker

`docker build -t crackwits --build-arg NEXT_PUBLIC_SITE_URL=... --build-arg DATABASE_URI=... (and the other build
arguments listed in the Dockerfile) .`, then `docker run -p 3000:3000 --env-file .env crackwits` behind your own HTTPS proxy.
Alternatively pass a `.env` file as a BuildKit secret: `docker build --secret id=dotenv,src=.env -t crackwits .`.

### Option C: a VPS without Docker

Install Node 24 and Postgres, then:

```bash
npm ci
npm run migrate            # create/update the tables (first time: also NODE_ENV=production npm run seed)
npm run build              # needs the environment variables, not the database
NODE_ENV=production npm start   # or run under pm2/systemd; put nginx or Caddy in front for HTTPS
```

For a brand-new database run `NODE_ENV=production npm run seed` before the first visit. The reverse proxy must set
`X-Forwarded-For` (nginx: `proxy_set_header X-Forwarded-For $remote_addr;`) for the rate limits to see real client addresses.

### After deploying

Open the admin → **Settings → Site settings** and replace the `#` social links, check the contact email and default
SEO. Submit a test brief on `/briefus` and confirm it appears under **Content → Briefs** (and, with SMTP set, in the inbox).

---

## 8. Backups

You need two things: the **database** (all content) and the **media files**.

**Database.** [`scripts/backup.sh`](scripts/backup.sh) writes a compressed `pg_dump` to `./backups` and prunes old ones.

```bash
scripts/backup.sh                          # uses DATABASE_URI from .env

# nightly at 02:30, keep 30 days:
30 2 * * *  cd /srv/crackwits && KEEP_DAYS=30 scripts/backup.sh >> backups/backup.log 2>&1
```

Copy `./backups` **off the server** (rclone/rsync to R2, S3 or another machine), otherwise a dead server takes the
backups with it. Managed hosts add their own protection: Neon keeps point-in-time history, check your plan's retention.
Restore with `gunzip -c backups/<file>.sql.gz | psql "$DATABASE_URI"`, and **test a restore into a scratch database**
before you need it.

**Media.** With S3/R2, turn on bucket versioning and a lifecycle rule, or replicate to a second bucket
(`rclone sync r2:crackwits-media backup:crackwits-media`). With the local `media` volume, archive it alongside the
database dumps. The originals of the site's own images also live in `public/` in git.

**Also keep safe:** your `.env` (in a password manager, not in git) and the repository itself. Losing `PAYLOAD_SECRET`
only logs users out; losing the database or the bucket loses content.

---

## 9. Security notes

Implemented in Phases 4–5 (see git history): validated environment, role-gated admin, strong-password policy, account
lockout (5 attempts / 10 minutes) and per-IP login limits, short-lived `httpOnly`/`SameSite=Strict` sessions, CSRF and
CORS limited to the site origin, upload type/size limits with EXIF stripping, CSP and the other security headers
(`next.config.mjs`), brief form with honeypot/Turnstile/rate limit/validation, GraphQL disabled, `npm audit` reviewed.

Known trade-offs:

- The script CSP keeps `'unsafe-inline'` because Next's hydration needs it (a nonce would make every page dynamic).
- Rate limits are in-memory, per server process. Scaling to several instances needs a shared store (Redis/Upstash).
- Next.js 15.5.29 is outside Payload 3.94's declared peer range (it lists 15.4.x), forced with an `overrides` entry in
  `package.json` because 15.4.x still has critical advisories. Re-check when Payload publishes a newer release.
- Remaining `npm audit` items are dev-tooling (`esbuild`, `drizzle-kit`) and the rich-text editor's unused server renderer.
- Colour contrast of some muted grey text and the small filter buttons is below WCAG AA; fixing it changes the design.

Run `npm audit --omit=dev` regularly and update Next.js/Payload promptly.

---

## 10. Troubleshooting

| Symptom                                        | Fix                                                                                                                                                                                              |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Invalid environment configuration` on start   | The listed variable is missing or malformed; see section 2.                                                                                                                                      |
| Admin login does nothing / 403                 | The browser origin is not `NEXT_PUBLIC_SITE_URL` or in `ALLOWED_ORIGINS` (a different port counts).                                                                                              |
| Contact form says "Forbidden" (403)            | The page origin is not `NEXT_PUBLIC_SITE_URL` or in `ALLOWED_ORIGINS`. Locally any `localhost`/`127.0.0.1` port is accepted; on a server add the extra domain (e.g. `www`) to `ALLOWED_ORIGINS`. |
| `payload` CLI fails with `Illegal constructor` | Needs `"type": "module"` in `package.json` (already set); use Node 22/24.                                                                                                                        |
| `EBUSY`/`EPERM` on `npm install` (Windows)     | Stop `npm run dev` first; it locks Next's compiler binary.                                                                                                                                       |
| Pages show the error page after a deploy       | The site cannot reach the database, or it is empty: check `DATABASE_URI` and run migrate + seed (see Deployment).                                                                                |
| Pages show old content after an edit           | Only published content is shown; save with **Publish**, not just draft.                                                                                                                          |
| Images 404 locally after cloning               | Run `npm run seed` (uploads live in the database and `./media`, not in git).                                                                                                                     |
