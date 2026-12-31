# ReturnDesk

An internal returns management tool for a small online store. Support agents raise, review, and resolve return requests — with a full audit trail, analytics dashboard, and enforced business rules.

**Live:** https://returndesk-deployment.vercel.app  
**Repo:** https://github.com/Prex-26/returndesk

---

## What it does

- Raise return requests with customer and order details, an issue description, and a reason
- Move requests through a fixed lifecycle: Open → In Review → Approved → Completed / Rejected
- Approve with a resolution (Refund with amount, Replacement, or Store Credit)
- Reject with a written reason
- Add notes at any point — immutable, chronological audit trail
- Search, filter by status and reason, sort, and paginate — all executed in PostgreSQL
- Analytics dashboard with status distribution, reason breakdown, and activity over time
- All five business rules enforced server-side — the API rejects illegal operations directly

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.5 (App Router) |
| Language | TypeScript 5 (strict mode) |
| Styling | Tailwind CSS 4 |
| Database | PostgreSQL — Neon |
| ORM | Prisma 7 (driver adapter pattern) |
| Validation | Zod 4 |
| Charts | Recharts 2 |
| Testing | Vitest 5 |
| Deployment | Vercel + Neon |

---

## Setup from a clean machine

### Prerequisites

- Node.js 20+
- npm 10+
- A PostgreSQL database (see [Database setup](#database-setup) below)

```bash
# Clone
git clone https://github.com/Prex-26/returndesk.git
cd returndesk

# Install
npm install

# Configure
cp .env.example .env
# → edit .env and set DATABASE_URL

# Migrate (creates all tables, enums, constraints, indexes)
npx prisma migrate deploy --config prisma7.config.ts

# Generate Prisma client
npx prisma generate --config prisma7.config.ts

# Seed (45 sample requests across all statuses and reasons)
npm run seed

# Run
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Database setup

> Prisma does **not** create the database. `migrate deploy` runs against an existing PostgreSQL instance. The database must exist first.

### Neon (recommended — free tier)

1. Sign up at [neon.tech](https://neon.tech)
2. Create a project — Neon provisions a database called `neondb` automatically
3. Copy the connection string from the **Connect** panel:
   ```
   postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require
   ```
4. Paste it into `.env` as `DATABASE_URL`
5. Run `npx prisma migrate deploy --config prisma7.config.ts`

### Local — Docker

```bash
docker run -d --name returndesk-db \
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=returndesk \
  -p 5432:5432 postgres:16

# DATABASE_URL=postgresql://postgres:postgres@localhost:5432/returndesk
npx prisma migrate deploy --config prisma7.config.ts
```

### Migrations

| File | What it creates |
|---|---|
| `20261230133149_init` | Tables, enums, reference unique index, note composite index |
| `20261230134220_business_constraints` | Three CHECK constraints + partial unique index (one live request per order item) |
| `20261231000001_note_status_at_creation` | `statusAtCreation` on Note |
| `20261231000002_rejection_reason` | `rejectionReason` on ReturnRequest |
| `20261231000003_issue_description` | `issueDescription` on ReturnRequest |

---

## Seed data

```bash
npm run seed
```

Inserts 45 realistic requests — perfectly balanced across all 5 statuses and all 5 reasons (9 each). Every request has a detailed issue description. 12 have notes. All 9 rejected requests have a written rejection reason. Timestamps fall within the last 29 days so the analytics "Last 30 days" view shows all 45.

The script is repeat-safe — it clears existing `RTN-SEED*` records before inserting.

---

## Running tests

```bash
npm test
```

124 tests across 4 files, all hitting a real database. Each test opens a PostgreSQL transaction and rolls it back; a post-suite hook cleans up any records created by Prisma calls.

| File | Tests | Covers |
|---|---|---|
| `db-constraints.test.ts` | 24 | CHECK constraints and partial unique index via raw SQL |
| `services/requests.test.ts` | 29 | Business rule functions — pure, no DB |
| `api/requests.test.ts` | 54 | Full DAL integration: CRUD, transitions, notes, filters, pagination |
| `analytics.test.ts` | 17 | Date range logic and analytics aggregation queries |

---

## Architecture

```
Browser
  │
  ├── Server Components     → fetch from DAL directly (no spinner on first load)
  └── Client Components     → fetch('/api/...') for mutations, router.refresh() after
          │
          ▼
   Route Handlers           → parse HTTP input, call service/DAL, return response
          │
          ▼
   Service Layer            → pure business-rule functions, no I/O
   (src/lib/services/)        throws typed domain errors
          │
          ▼
   Data Access Layer        → all Prisma queries in one file
   (src/lib/dal/)             serialises Decimal → number before returning
          │
          ▼
   PostgreSQL               → enums, CHECK constraints, partial unique index
```

Route handlers stay thin. All rules live in the service layer as pure functions — testable without a web server.

---

## API

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/requests` | List with search, filter, sort, pagination |
| `POST` | `/api/requests` | Create — reference generated server-side |
| `GET` | `/api/requests/:id` | Full request with notes |
| `PATCH` | `/api/requests/:id` | Edit details |
| `POST` | `/api/requests/:id/transition` | Change status |
| `POST` | `/api/requests/:id/notes` | Add a note |
| `DELETE` | `/api/requests/:id` | Soft-delete |
| `GET` | `/api/analytics` | Summary metrics, status/reason counts, daily activity |

All errors follow a consistent shape:
```json
{ "error": { "code": "INVALID_TRANSITION", "message": "Cannot transition a IN_REVIEW request to OPEN." } }
```
Status codes are used honestly: `400` bad input, `404` not found, `409` conflict, `500` unexpected.

---

## Business rules

All five are enforced on the server. The UI only reflects what the server allows — the API will reject illegal calls directly.

| Rule | Implementation |
|---|---|
| **Status flow** — `Open → In Review → Approved → Completed` and `In Review → Rejected`. Terminal states cannot transition. | `assertTransitionAllowed()` in service layer |
| **Approval needs a resolution** — Refund requires a positive amount; Replacement/Store Credit must have no amount. | `validateApproval()` + DB CHECK constraint |
| **One live request per item** — cannot create a duplicate while a live request exists for the same `(orderNumber, orderItemId)`. | Partial unique index; app catches `P2002` |
| **Locked once decided** — Approved/Rejected/Completed requests cannot be edited. Notes can still be added. | `assertEditable()` |
| **Removal is soft** — Only Open or Rejected requests can be removed. Record is preserved in the database. | `assertDeletable()` + `deletedAt` timestamp |

---

## Design decisions

**Partial unique index over application-level duplicate check**  
An application check has a race condition — two concurrent inserts can both pass the check and both succeed. The database index makes the second insert physically fail. The app catches error code `P2002` and returns `409 DUPLICATE_REQUEST`.

**CASE expression in the resolution/refundAmount constraint**  
`NULL = 'REFUND'` evaluates to `NULL` in PostgreSQL, not `FALSE`. An OR-chain with a NULL operand can evaluate to NULL, which the database treats as "not violated." The CASE expression short-circuits correctly — this was caught by a failing test before it reached production.

**`updateMany` with a status guard for transitions**  
Using `WHERE id = ? AND status = currentStatus` as the update condition is optimistic concurrency control. If another agent transitions the same request first, the update matches 0 rows and the API returns `409` without needing a serialisable transaction.

**URL-based state for dashboard filters**  
Every filter combination is bookmarkable. The Back button restores the previous view. Server Components read `searchParams` and return a fully-rendered page on first load — no client-side loading spinner.

---

## Assumptions

1. **Soft-deleted requests do not block new requests.** The partial unique index has `WHERE deletedAt IS NULL`, so removing a request immediately allows a replacement to be raised.
2. **Notes are immutable.** There is no edit or delete endpoint for notes — they form a trusted audit trail.
3. **No authentication.** This is an internal agent-facing tool; authentication was listed as an explicit non-goal.
4. **Rejection requires a written reason.** This creates a clear audit trail and informs the customer.
5. **All timestamps display in IST (Asia/Kolkata).** The business context is India; IST is applied consistently across the entire UI and API.
6. **`refundAmount` is a gross amount.** No tax calculation, currency conversion, or payment processing.

---

## What is not implemented

These were explicitly out of scope per the assignment brief:

- Customer login / customer portal
- Authentication and role-based access
- Payment processing
- Shipping label generation
- Email / SMS / WhatsApp notifications
- External order-management system integrations
