# Technical decisions and incomplete features

This document explains the main choices behind NEXORA AI, the trade-offs they involve, and
what is not finished yet.

## 1. Key technical decisions

### Next.js App Router with Server Components
Pages that show data (audit results, leads, proposals, dashboard) are **Server Components**: they
read the database on the server and stream HTML, so no data API call or loading spinner is needed
on first view. Only interactive parts (audit form, AI section, status dropdowns, notes, proposal
editor, PDF download) are Client Components that call the JSON API.

`cacheComponents` (Partial Prerendering) is on: the static shell of each page is prerendered and
the per-request part is streamed inside `<Suspense>`, so every data page shows a skeleton
immediately.

### Feature folders with clear layers
Code is grouped by feature (`audit`, `recommendations`, `reports`, `leads`, `proposals`,
`analytics`, `auth`) and, inside each, by layer:

- **route handler**: validate input (Zod), check the role, call a service;
- **service**: business rules;
- **repository**: Prisma queries only;
- **client**: one external HTTP API only.

Rules that are easy to get wrong (severity, grounding, lockout, proposal drafts) are **pure
functions** with unit tests. Changing the AI provider meant replacing one client file.

### PostgreSQL (Neon) + Prisma
The data is relational (lead → audit → proposal → items, notes, users), and Postgres also offers
**JSONB** for flexible parts (findings, trimmed raw evidence, AI output). Neon gives a free managed
database with a pooled connection for the app and a direct one for migrations.

- `AuditResult` has **one row per device**, so partial results (mobile worked, desktop failed) are natural.
- Money is stored as **integer cents** (`priceCents`), so there are no rounding errors.
- Delete rules protect history: notes are deleted with their lead, a lead keeps existing if its
  audit is removed, and a lead with proposals cannot be deleted.

### Audit engine
- Mobile and desktop run **in parallel**; each is caught separately so one failure never loses the other.
- 90-second timeout per call; **one retry** only for network errors, timeouts and 5xx; never for 4xx or quota errors.
- Google's 0–1 scores are converted to 0–100. Failing Lighthouse checks become findings; the
  High/Medium/Low label is derived from Google's own score weight and estimated time savings.
- The audit runs **inside the request** (typically 10–60 s). This keeps the system simple (no
  queue or worker) and was acceptable for this scope; see "Incomplete features".

### AI recommendations: grounded and optional
- The prompt contains **only the URL and the measured findings**, never names or emails.
- The model must return **structured JSON** that matches a schema generated from our Zod schema.
- The answer is treated as **untrusted**: every item is validated again, and only recommendations
  that cite **finding ids that exist in this audit** are kept, which stops invented issues.
- The AI runs **after** the scores are shown and is stored once per audit. If it fails, scores and
  the PDF are unaffected and the page offers "Try again".

### Google Gemini instead of the suggested Claude API
The brief suggested the Claude API. I used **Google Gemini** because a Gemini API key was
available for this project. It supports structured JSON output, and it answered in about 7
seconds in testing. Because the AI call is isolated in `gemini.client.ts`, switching providers
again only means replacing that file.

Quota handling avoids wasted requests:
- A `429` (quota used up) is **never retried**. It is saved as `AI_QUOTA`, and the page shows "The AI limit is full right now. Please try again later."
- A cooldown (Google's `retryDelay`, or 60 s) stops further calls to Gemini until the limit resets.

### PDFs on the server
`@react-pdf/renderer` builds PDFs from React components on the server, using built-in fonts (no
network font fetching at render time). One shared branded layout gives both reports the same
header, footer, sources and page numbers. Headings move to the next page together with their
content.

### Authentication and authorization
- A signed JWT (HS256, `jose`) is stored in an HttpOnly, Secure, SameSite=Lax cookie for 8 hours. It holds only the user id and role.
- `getSession()` verifies the token **and reloads the user from the database**, so a deactivated user loses access immediately.
- Every admin API route calls `requireRole()` first. The `/admin` redirect in `proxy.ts` is only a fast user-experience check, not the security layer.
- Passwords use bcrypt (cost 12), accounts lock for 15 minutes after 5 failed attempts, and the sign-in error is generic.

### Rate limiting in Postgres
Serverless and multi-instance hosting do not share memory, so rate-limit counters live in a
Postgres table and are updated with a single atomic `INSERT … ON CONFLICT` query. IPs are stored
as HMAC hashes. Cheap validation runs **before** the limit, so typing mistakes do not use up a
visitor's quota. If the limiter itself fails, it allows the request and logs a warning, so the
site stays usable.

### Consistent errors
A closed list of error codes (`src/lib/errors.ts`) maps each code to an HTTP status, a safe
message and whether a retry makes sense. Every route is wrapped by `withApiHandler`, which turns
any error into the same JSON shape, and validation errors include per-field messages. Unexpected
errors are logged with details on the server, and the user only sees a generic message.

### Data honesty
- Scores are never invented. A missing value is shown as "Not available", never as 0.
- Measured data ("Measured by Google PageSpeed Insights") and AI text ("AI suggestion, may contain mistakes") are labelled separately on screen and in the PDF.
- Every result shows the time it was measured. All dates are shown in UTC, so the server and the browser render the same text.
- Prices and timelines are always marked as estimates.

### Concurrent proposal editing
Saving a proposal sends the `updatedAt` value the editor loaded. If someone else saved first, the
update matches no row and the API returns `CONFLICT`, so the editor asks to reload instead of
silently overwriting changes (optimistic concurrency).

### Hosting: Render + Neon
The app runs as a normal Node.js web service on Render's free plan, so long audit requests are
not cut off by short serverless limits. The trade-off is a cold start after 15 idle minutes.
Prisma waits up to 15 seconds to start a transaction, so the first query still succeeds while the
free Neon database wakes up.

---

## 2. Incomplete features and next steps

| Not done yet | Why / current workaround | Next step |
|---|---|---|
| **Sending proposals by email** | "Mark as sent" records the status and date; the team downloads the PDF and sends it themselves | Email the PDF with a transactional email service and record delivery |
| **Background audit jobs with live progress** | Audits run inside the request (10–60 s), with a progress timer on screen | Queue + worker, progress via polling or server-sent events |
| **User management screen** | Users are created with `npm run db:seed` | Admin page to invite, deactivate and change roles |
| **Password reset** | Not implemented | Time-limited reset tokens by email |
| **Correct 404 status for unknown ids** | The not-found page is shown, but with status 200 because the page is streamed | Check existence before streaming |
| **Shared AI quota cooldown** | Kept in memory per server instance | Store the cooldown in Postgres |
| **End-to-end browser tests** | 170 unit tests and HTTP journey scripts | Playwright tests for the main journeys |
| **Brand fonts in PDFs** | PDFs use built-in Helvetica | Embed the brand fonts |
| **Audit history per website** | Each audit is stored separately | Compare scores over time for the same site |
| **Data deletion on request** | Done manually in the database | Admin action to delete a lead and its data |
