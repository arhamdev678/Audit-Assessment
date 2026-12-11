# NEXORA AI: Website Intelligence & Growth Studio

A website audit and lead management app for **Rabeeb Codes Technologies**.

A visitor enters a website address. The app tests it with **Google PageSpeed Insights** on
mobile and desktop and saves the results in PostgreSQL. **Google Gemini** then turns the
measured issues into plain-language fixes (High / Medium / Low). The visitor can download a
branded PDF report and ask for a follow-up. The team manages those leads in an admin area,
tracks them through a pipeline, and builds editable proposals with a PDF export.

|                                               |                                                                                |
| --------------------------------------------- | ------------------------------------------------------------------------------ |
| **Live app**                                  | https://nexora-ai-atsc.onrender.com                                            |
| **Admin sign-in**                             | https://nexora-ai-atsc.onrender.com/admin/login (credentials shared privately) |
| **Sample audit PDF**                          | [docs/samples/sample-audit-report.pdf](docs/samples/sample-audit-report.pdf)   |
| **Sample proposal PDF**                       | [docs/samples/sample-proposal.pdf](docs/samples/sample-proposal.pdf)           |
| **Database schema**                           | [docs/database.md](docs/database.md)                                           |
| **API endpoints**                             | [docs/api-endpoints.md](docs/api-endpoints.md)                                 |
| **Technical decisions & incomplete features** | [docs/decisions.md](docs/decisions.md)                                         |

> The live app runs on Render's free plan. After 15 minutes without visitors it goes to sleep,
> so the **first request can take about 50 seconds**. After that it is fast.

---

## Features

### Visitor side

- **Website audit:** enter any public URL; mobile and desktop are tested in parallel by Google PageSpeed Insights (Lighthouse).
- **Results page:** four category scores (Performance, Accessibility, Best Practices, SEO), five core metrics, and every failing check grouped by category with a severity.
- **AI recommendations:** Google Gemini explains the measured issues in plain language, grouped High / Medium / Low, each linked to the findings it is based on.
- **Branded PDF report** of the audit, with measured data and AI text clearly labelled.
- **Follow-up request** with an explicit consent checkbox; it creates a lead.
- **Partial results:** if one device fails, the other is still shown; if the AI fails, scores and the PDF still work.

### Admin side

- **Sign-in with roles:** `ADMIN` and `MEMBER` (only an admin can assign leads).
- **Dashboard:** total audits, audits in the last 7 days, leads per status, recent leads.
- **Leads:** search, filter by status (New, Contacted, Proposal Sent, Won, Closed), pagination, assignment, notes.
- **Audits:** every audit run, searchable.
- **Proposal builder:** pick audit findings → a draft with suggested services is created → edit services, deliverables, weeks and the **estimated budget** → branded **proposal PDF** → mark as sent (the lead moves to _Proposal Sent_).

---

## Tech stack

| Area       | Choice                                                                                          |
| ---------- | ----------------------------------------------------------------------------------------------- |
| Framework  | Next.js 16 (App Router, Server Components, Partial Prerendering), React 19, TypeScript (strict) |
| Styling    | Tailwind CSS v4, lucide-react icons, Playfair Display + Manrope fonts                           |
| Database   | PostgreSQL on Neon, Prisma 7 with the `@prisma/adapter-pg` driver adapter                       |
| Validation | Zod 4 (the same schemas are used by forms and API routes)                                       |
| Auth       | Signed JWT (`jose`, HS256) in an HttpOnly cookie; passwords hashed with `bcryptjs`              |
| Audit data | Google PageSpeed Insights API v5                                                                |
| AI         | Google Gemini API (structured JSON output)                                                      |
| PDFs       | `@react-pdf/renderer` (rendered on the server)                                                  |
| Tests      | Vitest (170 tests)                                                                              |
| Hosting    | Render (web service) + Neon (database)                                                          |

---

## Getting started (local)

### Requirements

- Node.js **20.9 or newer** (22 LTS recommended)
- A PostgreSQL database (a free [Neon](https://neon.tech) project works)
- A Google **PageSpeed Insights** API key and a Google **Gemini** API key

### Steps

```bash
git clone https://github.com/arhamdev678/Audit-Assessment.git
cd Audit-Assessment
npm install                      # also runs "prisma generate"

cp .env.example .env             # then fill in the values (see below)

npx prisma migrate deploy        # create the tables
npm run db:seed                  # create the admin user from SEED_ADMIN_*

npm run dev                      # http://localhost:3000
```

Production build: `npm run build` then `npm start`.

### Environment variables

| Variable                                                          | Required        | Description                                                                                              |
| ----------------------------------------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                    | Yes             | Pooled PostgreSQL connection string, used by the app at runtime                                          |
| `DIRECT_URL`                                                      | For migrations  | Direct (non-pooled) connection string, used by the Prisma CLI                                            |
| `PAGESPEED_API_KEY`                                               | Yes in practice | Google PageSpeed Insights key. Without one, Google's keyless quota is often 0 and audits fail            |
| `GEMINI_API_KEY`                                                  | Optional        | Google Gemini key. Without it, audits still work and the AI section says recommendations are unavailable |
| `GEMINI_MODEL`                                                    | No              | Gemini model id (default `gemini-3.5-flash`)                                                             |
| `SESSION_SECRET`                                                  | Yes             | At least 32 random characters, used to sign admin sessions                                               |
| `APP_URL`                                                         | Yes             | Public base URL of the app                                                                               |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` / `SEED_ADMIN_NAME`    | For seeding     | Admin account created by `npm run db:seed`                                                               |
| `SEED_MEMBER_EMAIL` / `SEED_MEMBER_PASSWORD` / `SEED_MEMBER_NAME` | Optional        | A demo `MEMBER` account, to show role-based access                                                       |

All variables are validated at startup in `src/lib/env.ts`; a missing or invalid value stops the app with a clear message.

### Scripts

| Command                           | What it does                                          |
| --------------------------------- | ----------------------------------------------------- |
| `npm run dev`                     | Development server                                    |
| `npm run build` / `npm start`     | Production build / server                             |
| `npm test`                        | Run the unit tests (Vitest)                           |
| `npm run typecheck`               | TypeScript check                                      |
| `npm run lint` / `npm run format` | ESLint / Prettier                                     |
| `npm run db:migrate`              | Create and apply a migration (development)            |
| `npm run db:seed`                 | Create or update the admin (and optional member) user |
| `npm run db:studio`               | Browse the database                                   |

---

## Architecture

```text
Browser
  │  pages (server-rendered HTML)          API calls from interactive components
  ▼                                        ▼
src/app/**/page.tsx  (Server Components)   src/app/api/**/route.ts  (Route Handlers)
  │                                          │  validate (Zod) → check role → call service
  └──────────────────┬───────────────────────┘
                     ▼
        src/features/<feature>/server/*.service.ts      business rules
           │                    │                     │
           ▼                    ▼                     ▼
   *.repository.ts      pagespeed.client.ts      gemini.client.ts
   (Prisma → Postgres)  (Google PageSpeed)       (Google Gemini)
```

### Folder structure

```text
src/
├── app/            Routing only: pages, layouts, loading/error screens, API routes
│   ├── (public)/        home, /audit/[id], /privacy
│   ├── admin/           /admin/login and the protected admin area
│   └── api/             REST endpoints
├── features/       One folder per feature: audit, recommendations, reports, leads,
│                   proposals, analytics, auth
│   └── <feature>/
│       ├── components/     UI for this feature
│       ├── server/         services, repositories, external clients (server-only)
│       ├── *.schema.ts     Zod schemas shared by browser and server
│       └── *.types.ts      types
├── components/     Shared UI (ui/, feedback/, layout/)
├── lib/            Shared helpers: errors, API envelope, DB client, env, rate limit,
│                   logger, SSRF guard, formatters
├── config/         Limits, site texts, proposal templates
└── proxy.ts        Redirects signed-out users away from /admin pages
prisma/             Schema, migrations, seed
tests/              Vitest unit tests and fixtures (incl. a real PageSpeed response)
```

### Key rules in the code

- **Layers:** route handler → service → repository (database) or client (HTTP). Pages and routes never query the database directly.
- **One response shape** for every API route: `{ ok: true, data }` or `{ ok: false, error: { code, message } }`, with a fixed list of error codes (`src/lib/errors.ts`). Stack traces and upstream errors are never sent to the browser.
- **Every screen handles four states:** loading, empty, error and success.
- **Data honesty:** scores come only from Google. A missing value is shown as "Not available", never as 0. Measured data and AI text are labelled separately on screen and in PDFs. Prices are always marked as estimates.

### Security

- **SSRF protection** (`src/lib/security/url-guard.ts`): only public http/https URLs on ports 80/443; localhost, private and internal addresses are blocked, including after DNS lookup.
- **Rate limits** stored in Postgres (they work across serverless instances), with IPs stored as HMAC hashes: audits 5/hour, AI 10/hour, follow-ups 5/hour, PDFs 30/hour, sign-in 10 per 15 minutes.
- **Sign-in:** bcrypt hashes, lockout after 5 failed attempts for 15 minutes, a generic error message, and an HttpOnly + Secure + SameSite=Lax cookie that expires after 8 hours.
- **Authorization:** every admin API route checks the session and role against the database; the `/admin` redirect in `proxy.ts` is only for user experience.
- **CSRF:** SameSite cookies plus an `Origin` check on every non-GET request.
- **Privacy:** only the URL and measured results are sent to the AI, never names or emails. The logger removes emails, passwords and tokens.

---

## Testing

```bash
npm test
```

170 unit tests cover the SSRF guard, the PageSpeed client and parser (including a real Google response), severity rules, the AI prompt, grounding and Gemini quota handling, passwords, session tokens, lockout and roles, lead updates, proposal drafts and rules, PDF reports, formatters and error handling.

The full journey (audit → AI → PDF → lead → sign-in → status → note → proposal → PDF → mark as sent) was also tested end-to-end over HTTP. On the live deployment, audits, AI recommendations, PDFs, sign-in and the admin pages were checked.

---

## Known limitations

- **Cold start on the free hosting plan:** the first request after 15 idle minutes can take about 50 seconds.
- **Audits run inside the request** (about 10–60 seconds). A background queue with live progress would scale better; see `docs/decisions.md`.
- **Performance scores vary between runs.** This is how Lighthouse works (live test on a simulated phone); the time of each test is shown.
- **"Mark as sent" does not email the client.** The team downloads the proposal PDF and sends it themselves.
- **No user-management screen:** users are created with the seed script.
- **No password-reset flow** for admins.
- **Unknown audit or lead ids** show the "not found" page, but with HTTP status 200 instead of 404, because the page is streamed.
- **The AI quota cooldown** is kept in memory per server instance.
- **No end-to-end browser tests** (Playwright); testing is unit tests plus HTTP scripts.

More detail, and the reasons behind the main choices, are in [docs/decisions.md](docs/decisions.md).
