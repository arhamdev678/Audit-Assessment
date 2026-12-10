# API endpoints

All JSON responses use one envelope (`src/lib/api-types.ts`):

```ts
{ ok: true, data: T }
{ ok: false, error: { code: ErrorCode, message: string, fieldErrors?: Record<string, string[]> } }
```

Error codes, HTTP statuses and messages: `ERROR_CATALOG` in `src/lib/errors.ts`.
PDF endpoints return `application/pdf` on success and the JSON envelope on error.
Every route is wrapped in `withApiHandler` (`src/lib/api-handler.ts`).
`withApiHandler` also rejects state-changing requests whose `Origin` header is not our own host (`FORBIDDEN`),
as CSRF defence in depth on top of the `sameSite=lax` session cookie.

Route durations (`maxDuration`): `POST /api/audits` 300 s (two Lighthouse runs in parallel),
`POST /api/audits/[id]/recommendations` 120 s, PDF routes 60 s.

## Public

| Method | Path                                 | Body / query                                        | Success `data`                         | Rate limit | Notes                                                                                     |
| ------ | ------------------------------------ | --------------------------------------------------- | -------------------------------------- | ---------- | ----------------------------------------------------------------------------------------- |
| POST   | `/api/audits`                        | `createAuditSchema`: `{ url, contact? }`            | `CreateAuditResult` (201)              | `audit`    | SSRF guard → PageSpeed mobile + desktop in parallel → saved. Partial success = 201 with `status: "PARTIAL"`. Creates a lead when `contact` is given. |
| GET    | `/api/audits/[id]`                   | —                                                   | `AuditView`                            | —          | 404 `NOT_FOUND` for unknown id.                                                           |
| POST   | `/api/audits/[id]/recommendations`   | —                                                   | `AiView`                               | `aiRetry`  | Runs or retries the AI step (Google Gemini). AI failure → 200 with `ai.status: "FAILED"` and `errorCode` `AI_UNAVAILABLE` or `AI_QUOTA` (provider limit full; no further provider calls until it resets). Scores untouched. |
| GET    | `/api/audits/[id]/report`            | —                                                   | PDF file                               | `report`   | Branded audit report. `Content-Disposition: attachment`.                                  |
| POST   | `/api/leads`                         | `createLeadSchema`                                  | `CreateLeadResult` (201)               | `lead`     | "Request follow-up" on the results page. Requires `consent: true`.                        |

## Auth

| Method | Path               | Body          | Success `data`  | Rate limit | Notes                                                                        |
| ------ | ------------------ | ------------- | --------------- | ---------- | ---------------------------------------------------------------------------- |
| POST   | `/api/auth/login`  | `loginSchema` | `Session`       | `login`    | Sets httpOnly cookie. Same `UNAUTHORIZED` message for unknown email / wrong password. Lockout after 5 failures. |
| POST   | `/api/auth/logout` | —             | `null`          | —          | Deletes the cookie.                                                          |

## Admin (every handler calls `requireRole` first)

| Method | Path                                   | Body / query                          | Success `data`                | Roles          |
| ------ | -------------------------------------- | ------------------------------------- | ----------------------------- | -------------- |
| GET    | `/api/admin/stats`                     | —                                     | `DashboardStats`              | ADMIN, MEMBER  |
| GET    | `/api/admin/audits`                    | `auditListFiltersSchema` (query)      | `Paginated<AuditListItem>`    | ADMIN, MEMBER  |
| GET    | `/api/admin/leads`                     | `leadFiltersSchema` (query)           | `Paginated<LeadListItem>`     | ADMIN, MEMBER  |
| GET    | `/api/admin/leads/[id]`                | —                                     | `LeadDetail`                  | ADMIN, MEMBER  |
| PATCH  | `/api/admin/leads/[id]`                | `updateLeadSchema`                    | `LeadListItem`                | status: ADMIN, MEMBER · assign: ADMIN |
| POST   | `/api/admin/leads/[id]/notes`          | `createNoteSchema`                    | `LeadNoteView` (201)          | ADMIN, MEMBER  |
| GET    | `/api/admin/team`                      | —                                     | `TeamMember[]`                | ADMIN, MEMBER  |
| GET    | `/api/admin/proposals`                 | `?leadId=` (optional)                 | `ProposalListItem[]`          | ADMIN, MEMBER  |
| POST   | `/api/admin/proposals`                 | `createProposalSchema`                | `{ id }` (201)                | ADMIN, MEMBER  |
| GET    | `/api/admin/proposals/[id]`            | —                                     | `ProposalView`                | ADMIN, MEMBER  |
| PUT    | `/api/admin/proposals/[id]`            | `updateProposalSchema`                | `ProposalView`                | ADMIN, MEMBER  |
| POST   | `/api/admin/proposals/[id]/send`       | —                                     | `ProposalView`                | ADMIN, MEMBER  |
| GET    | `/api/admin/proposals/[id]/pdf`        | —                                     | PDF file                      | ADMIN, MEMBER  |

## Service contracts (server-side)

Pages (Server Components) call services directly; routes call the same services.

| Service file                                            | Functions                                                                                                  |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `features/audit/server/audit.service.ts`                | `createAudit`, `findAuditView`, `listAudits`                                                                |
| `features/recommendations/server/recommendations.service.ts` | `generateRecommendations`                                                                            |
| `features/reports/server/reports.service.ts`            | `renderAuditReport`, `renderProposalReport`                                                                 |
| `features/auth/server/auth.service.ts`                  | `login`, `logout`, `getSession`, `requireRole`, `requirePageSession`, `listTeamMembers`                     |
| `features/leads/server/leads.service.ts`                | `createLead`, `createLeadFromAudit`, `listLeads`, `getLeadDetail`, `updateLead`, `addNote`                  |
| `features/analytics/server/analytics.service.ts`        | `getDashboardStats`                                                                                         |
| `features/proposals/server/proposals.service.ts`        | `createProposalDraft`, `getProposalView`, `listProposals`, `updateProposal`, `markProposalSent`             |

Types live next to them in `features/<f>/<f>.types.ts`; request schemas in `features/<f>/<f>.schema.ts`.
