# Launch checklist: things only you can do

Tick these off in order. Everything else is already done in code.

## 1. Secrets (do this first)

- [ ] **Change the local Postgres password** that was pasted into the chat during development
      (the `wits` user). It only ever lived in a local `.env`, but treat it as exposed.
- [ ] Generate **new** production secrets (do not reuse the local ones):
      `openssl rand -hex 32` for `PAYLOAD_SECRET`, `openssl rand -hex 24` for `PREVIEW_SECRET`.
- [ ] Create a strong **database password** for production (`POSTGRES_PASSWORD` or the Neon password).
- [ ] Store the production `.env` in a password manager. It must never be committed (`.env*` is gitignored).
- [ ] If any key was ever pasted into chat, email or a screenshot (Cloudflare, SMTP, bucket keys): rotate it.

## 2. Accounts and infrastructure

- [ ] **Database:** create the production PostgreSQL database (Neon or on the server). Use a **separate** database from
      development.
- [ ] **Media bucket:** create a Cloudflare R2 (or S3) bucket, a **public** domain for it (custom domain or `r2.dev`), and an
      API token limited to that bucket. Fill the `S3_*` variables. Add a CORS rule allowing your site origin.
- [ ] **Email (SMTP):** create SMTP credentials (e.g. Resend, Postmark, Google Workspace) and a verified sender address.
      Fill `SMTP_*` (`SMTP_FROM` defaults to `SMTP_USER` if that is an email address).
- [ ] **Brief recipients:** set `HR_EMAIL` (and optionally `HR_EMAIL1`) to the mailboxes, comma separated, that should receive every project brief
      from `/briefus`. Without SMTP nobody is emailed (briefs are still stored under Content → Briefs).
- [ ] **ClickUp (optional):** set `CLICKUP_EMAIL` to the list's "email to task" address to get a ClickUp task per brief.
- [ ] **Cloudflare Turnstile:** create a widget for your domain; fill `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and
      `TURNSTILE_SECRET_KEY`. **Required in production** (the app will not start without them); leave them empty only on
      your own machine, where the check is skipped.
- [ ] **Server:** a Dokploy instance (Linux server, ports 80 and 443 open, firewall keeping 5432 closed to the internet).
- [ ] **Dokploy application:** created from the repository (Dockerfile build); all variables added in its Environment tab.

## 3. Domain and HTTPS

- [ ] Point the domain's DNS (A/AAAA record) at the Dokploy server.
- [ ] Set `NEXT_PUBLIC_SITE_URL=https://your-domain` (no trailing slash) **before building**; it is baked into the build.
- [ ] Add the domain in Dokploy (port 3000, HTTPS on); the certificate is issued automatically once DNS resolves.
- [ ] If the site should also answer on `www`, add it to `ALLOWED_ORIGINS` and redirect one to the other.

## 4. First deployment

- [ ] Follow "Deployment" in the README for your route (migrations and seed run **before** the first visit).
- [ ] Open `/admin` and create the first **admin** account (12+ character password).
- [ ] Create accounts for editors with the **editor** role.
- [ ] Open **Settings → Site settings** and fix the real **social links** (currently `#facebook`, `#instagram`, …),
      the contact email and the default share image.
- [ ] Check **Content → Case studies**: 24 of 25 are flagged "Draft content (needs review)", which keeps their badge and
      `noindex`. Review `REVIEW.md`, replace the AI placeholder images, fill in the results figures, then untick the flag.
- [ ] **Insights → Creative Output** has no date. Add one if you want it shown on the card.

## 5. Verify on the live site

- [ ] Home, Work, a case study, Services, About, Insights and an article, Contact and the legal pages load.
- [ ] `/creative-output` redirects to `/insights/creative-output`.
- [ ] Submit a test brief on `/briefus`: it appears under **Content → Briefs** (delete the test) and the email arrives.
- [ ] Edit something in the admin, **Publish**, and see it on the site within a minute without a rebuild.
- [ ] In the admin, click **Preview** on a case study and confirm Live Preview shows unpublished changes.
- [ ] `/sitemap.xml` and `/robots.txt` look right. Submit the sitemap in Google Search Console.
- [ ] Check response headers at securityheaders.com (CSP, HSTS, frame options should all be present).
- [ ] Run Lighthouse on the live home page.

## 6. Backups and monitoring

- [ ] Enable Dokploy's scheduled database backups (or `scripts/backup.sh` via cron) and copy the dumps **off the server**.
- [ ] **Do a test restore** into a scratch database.
- [ ] Turn on versioning or replication for the media bucket.
- [ ] Add an uptime check (UptimeRobot, Better Stack) on the home page and `/admin/login`.
- [ ] Decide who gets the "new brief" emails and who watches the inbox.

## 7. Licences and content questions

- [ ] **URW Geometric font:** confirm your licence covers the production domain (files are in `public/fonts/`).
- [ ] Confirm placeholder content flagged in `REVIEW.md` (domains, handles, client claims) before indexing the drafts.
- [ ] The three Insights articles were copied from your own Medium posts; make sure you are happy to host them here too
      (each has a "Read original on Medium" link).

## 8. Ongoing

- [ ] Run `npm audit --omit=dev` monthly; update Next.js and Payload when security releases appear.
- [ ] After changing the content model, create and commit a migration (`npm run migrate:create <name>`).
- [ ] Rotate `PAYLOAD_SECRET` and API keys when staff with access leave.
