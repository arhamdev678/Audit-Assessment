# Database

PostgreSQL (hosted on Neon) accessed through Prisma 7 with the `@prisma/adapter-pg` driver adapter.
The source of truth is [`prisma/schema.prisma`](../prisma/schema.prisma); this page explains it.

## Entity-relationship diagram

```mermaid
erDiagram
    User ||--o{ Lead : "is assigned"
    User ||--o{ LeadNote : writes
    User ||--o{ Proposal : creates
    Audit ||--|{ AuditResult : "has 1 per device"
    Audit ||--o{ Lead : "generates"
    Audit ||--o{ Proposal : "is referenced by"
    Lead ||--o{ LeadNote : has
    Lead ||--o{ Proposal : receives
    Proposal ||--|{ ProposalItem : contains

    User {
        string id PK
        string email UK
        string name
        string passwordHash
        Role role
        boolean isActive
        int failedLoginAttempts
        datetime lockedUntil
    }
    Audit {
        string id PK "cuid, used in public URL"
        string url
        string hostname
        AuditStatus status
        StepStatus aiStatus
        string aiSummary
        json aiRecommendations
        string requesterHash "HMAC of IP"
    }
    AuditResult {
        string id PK
        string auditId FK
        Device device
        StepStatus status
        string errorCode
        int performanceScore "null = not available"
        int accessibilityScore
        int bestPracticesScore
        int seoScore
        json findings
        json raw
    }
    Lead {
        string id PK
        string email
        string name
        string businessName
        datetime consentAt
        LeadStatus status
        string auditId FK
        string assignedToId FK
    }
    LeadNote {
        string id PK
        string leadId FK
        string authorId FK
        string body
    }
    Proposal {
        string id PK
        ProposalStatus status
        string leadId FK
        string auditId FK
        string createdById FK
        string[] objectives
        json selectedFindings "snapshot"
        string timelineEstimate
        string currency
    }
    ProposalItem {
        string id PK
        string proposalId FK
        int position
        string service
        string[] deliverables
        int estimatedWeeks
        int priceCents
    }
```

## Tables

| Model (table)                   | Purpose                                                                                     |
| ------------------------------- | ------------------------------------------------------------------------------------------- |
| `User` (`users`)                | Team members who can log in. Role `ADMIN` or `MEMBER`. Passwords stored as bcrypt hashes.  |
| `Audit` (`audits`)              | One visitor audit request for a URL, plus the AI step result.                              |
| `AuditResult` (`audit_results`) | One PageSpeed run per device (`MOBILE`, `DESKTOP`): scores, core metrics, findings.        |
| `Lead` (`leads`)                | A visitor who asked to be contacted. Holds only follow-up data + sales status.              |
| `LeadNote` (`lead_notes`)       | Internal notes on a lead, written by team members.                                          |
| `Proposal` (`proposals`)        | Draft or sent service proposal for a lead, built from selected audit findings.             |
| `ProposalItem` (`proposal_items`) | One service line in a proposal: deliverables, estimated weeks, estimated price.          |

## Enums

| Enum             | Values                                              |
| ---------------- | --------------------------------------------------- |
| `Role`           | `ADMIN`, `MEMBER`                                   |
| `AuditStatus`    | `PENDING`, `COMPLETED`, `PARTIAL`, `FAILED`         |
| `StepStatus`     | `PENDING`, `SUCCESS`, `FAILED`                      |
| `Device`         | `MOBILE`, `DESKTOP`                                 |
| `LeadStatus`     | `NEW`, `CONTACTED`, `PROPOSAL_SENT`, `WON`, `CLOSED` |
| `ProposalStatus` | `DRAFT`, `SENT`                                     |

## Design decisions

- **Partial results are first-class.** Each device run is its own `AuditResult` row with its own `status` and
  `errorCode`, and the AI step has its own `aiStatus` on `Audit`. If desktop or the AI fails, mobile results are
  still saved and shown. `Audit.status` is the summary: `COMPLETED`, `PARTIAL` or `FAILED`.
- **Measured vs AI data are stored apart.** Scores and findings come only from PageSpeed (`AuditResult`). AI text
  lives in `Audit.ai*` columns and is always labelled "AI-generated" in the UI and PDF.
- **Missing metric = `null`, never `0`.** A `0` would be an invented score. The UI shows "Not available".
- **Typed columns + JSON.** Values we display, sort or compare (scores, core metrics) have typed columns. The
  normalised findings list and a trimmed raw PageSpeed payload are `Json` (JSONB) and are read back through Zod.
- **Unguessable public IDs.** All IDs are cuid strings, so `/audit/[id]` links cannot be enumerated.
- **Data minimisation.** `Lead` stores only name (optional), email, business name (optional), message (optional)
  and `consentAt`. The requester IP is never stored — only an HMAC (`requesterHash`) used for rate limiting.
  No personal data is ever sent to the AI service.
- **Proposal snapshot.** `selectedFindings` copies the chosen findings into the proposal, so a proposal PDF
  stays correct even if the audit is later deleted (`auditId` becomes `null`).
- **Money in minor units.** `ProposalItem.priceCents` is an integer + `Proposal.currency` (ISO 4217). Totals are
  computed, not stored, so they can never drift. All prices and timelines are labelled as estimates.
- **History is protected.** Deleting a lead that has proposals is blocked (`Restrict`). Leads are closed
  (`CLOSED`), not deleted. Users are deactivated (`isActive = false`), not deleted.
- **Brute-force protection** lives on `User` (`failedLoginAttempts`, `lockedUntil`), so it works on serverless
  hosting without an extra store.

## Delete rules

| Relation                           | `onDelete` | Why                                                   |
| ---------------------------------- | ---------- | ----------------------------------------------------- |
| `AuditResult.audit`                | `Cascade`  | A device result has no meaning without its audit.     |
| `LeadNote.lead`                    | `Cascade`  | Notes belong to the lead.                             |
| `ProposalItem.proposal`            | `Cascade`  | Lines belong to the proposal.                         |
| `Lead.audit`, `Proposal.audit`     | `SetNull`  | Keep the lead/proposal if an audit is removed.        |
| `Lead.assignedTo`                  | `SetNull`  | Unassign instead of losing the lead.                  |
| `LeadNote.author`, `Proposal.createdBy` | `SetNull` | Keep the note/proposal; UI shows "Former team member". |
| `Proposal.lead`                    | `Restrict` | Sales history must not disappear by accident.         |

## Indexes

Every foreign key, every status column, `createdAt` on lists sorted by date, `Audit.hostname` (search),
`Lead.email` (find repeat leads), and `Audit(requesterHash, createdAt)` for the rate-limit count query.
`AuditResult(auditId, device)` is unique: one result per device per audit.

## Commands

| Command              | What it does                                                         |
| -------------------- | -------------------------------------------------------------------- |
| `npm run db:migrate` | Create + apply a migration in development (`prisma migrate dev`).    |
| `npm run db:generate`| Regenerate the typed client into `src/generated/prisma`.            |
| `npm run db:seed`    | Create/update the admin from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`. |
| `npm run db:studio`  | Browse the data in Prisma Studio.                                    |
| `npx prisma migrate deploy` | Apply migrations in production (Vercel build / CI).            |
