# ReturnDesk

An internal returns management tool for a small online store. Support agents raise return requests, review them, decide on a resolution, and close them out — all from a single desk.

**Live application:** https://returndesk-deployment.vercel.app

**Repository:** https://github.com/Prex-26/returndesk

---

## Setup from a clean machine

### Prerequisites

- Node.js 20 or later
- npm 10 or later
- A PostgreSQL database (see [Database setup](#database-setup) below)

### Steps

```bash
# 1. Clone
git clone https://github.com/Prex-26/returndesk.git
cd returndesk

# 2. Install dependencies
npm install

# 3. Set your database URL
cp .env.example .env
# Edit .env and set DATABASE_URL to your PostgreSQL connection string

# 4. Apply migrations — creates all tables, enums, CHECK constraints and indexes
npx prisma migrate deploy --config prisma7.config.ts

# 5. Generate the Prisma client
npx prisma generate --config prisma7.config.ts

# 6. Seed the database with 45 sample requests
npm run seed

# 7. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Database setup

> **Important:** Prisma does not create the database. `prisma migrate deploy` runs SQL against an *existing* PostgreSQL database. The database server and the empty database must exist before running migrations.

### Option A — Neon (recommended, free tier)

1. Go to [neon.tech](https://neon.tech) and create a free account.
2. Create a new project. Neon automatically creates a database called `neondb`.
3. Click **Connect** and copy the connection string:
   ```
   postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require
   ```
4. Paste it into `.env` as `DATABASE_URL`.
5. Run migrations:
   ```bash
   npx prisma migrate deploy --config prisma7.config.ts
   ```

### Option B — Local PostgreSQL with Docker

```bash
docker run -d \
  --name returndesk-db \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=returndesk \
  -p 5432:5432 \
  postgres:16

# Set in .env:
# DATABASE_URL=postgresql://postgres:postgres@localhost:5432/returndesk
npx prisma migrate deploy --config prisma7.config.ts
```

### What the migrations create

| Migration | Contents |
|---|---|
| `20261230133149_init` | `ReturnRequest` and `Note` tables, all enums, unique reference index, composite note index |
| `20261230134220_business_constraints` | Three CHECK constraints + partial unique index enforcing one live request per order item |
| `20261231000001_note_status_at_creation` | Adds `statusAtCreation` column to `Note` |
| `20261231000002_rejection_reason` | Adds `rejectionReason` column to `ReturnRequest` |

---

## Seed data

```bash
npm run seed
```

The seed script inserts 45 realistic return requests covering:
- Every status: 9 × Open, 9 × In review, 9 × Approved, 9 × Rejected, 9 × Completed
- Every reason: 9 × Damaged, 9 × Wrong item, 9 × Size issue, 9 × Not as described, 9 × Changed mind
- 12 requests with notes (1–3 notes each, in chronological order)
- Rejection reasons on all 9 Rejected requests
- Timestamps spread over the last 1–29 days so the default "Last 30 days" analytics view shows all 45

The script is **repeat-safe** — it deletes all existing `RTN-SEED*` records before inserting, so running it multiple times always gives a clean 45-record dataset.

---

## Running tests

```bash
npm test          # run once
npm run test:watch # watch mode
```

Tests require `DATABASE_URL` in `.env`. The test suite uses a real database — each test opens a PostgreSQL transaction and rolls it back after, plus a post-suite cleanup hook that deletes any records created by Prisma calls during the run.

**124 tests across 4 files:**

| File | Coverage |
|---|---|
| `src/tests/db-constraints.test.ts` | 24 tests — raw SQL tests for all CHECK constraints and the partial unique index |
| `src/tests/services/requests.test.ts` | 29 tests — pure unit tests for the status machine and all business rules |
| `src/tests/api/requests.test.ts` | 54 tests — DAL integration tests: create, list, search, filter, sort, paginate, edit, transition, notes, soft-delete |
| `src/tests/analytics.test.ts` | 17 tests — date range computation and analytics DB queries |

---

## Architecture

```
Browser
  │
  ├─ Server Components (Next.js App Router)
  │    Read data directly from the DAL (no HTTP round-trip for initial render)
  │    Pass serialised data to Client Components as props
  │
  └─ Client Components
       Call the REST API via fetch() for mutations
       Call router.refresh() to re-run the Server Component after each mutation
         │
         ▼
   Route Handlers  /api/requests/*
       Validate input with Zod schemas
       Catch domain errors and map them to HTTP responses
         │
         ▼
   Service Layer  src/lib/services/requests.ts
       Pure functions — no I/O, no HTTP
       Throws domain errors (InvalidTransitionError, LockedError, …)
         │
         ▼
   Data Access Layer  src/lib/dal/requests.ts
       All Prisma queries in one place
       Serialises Prisma Decimal → number before returning
         │
         ▼
   PostgreSQL (Neon)
       Enums, CHECK constraints, partial unique index
```

The key principle: **route handlers stay thin** — they parse HTTP input and format HTTP output. All business rules live in the service layer as pure functions, making them testable without a web server.

---

## Design decisions

### Why a partial unique index instead of an application-level duplicate check

An application-level check has a time-of-check vs time-of-use race condition. Two concurrent requests can both query "does a live request exist?" at the same millisecond, both get "no", and both insert. The database index makes the second insert physically fail with `P2002`. The application catches that error code and returns `409 DUPLICATE_REQUEST`. The database, not the application, is the source of truth.

### Why the resolution/refundAmount constraint uses a CASE expression

```sql
CHECK (
  CASE
    WHEN "resolution" IS NULL                   THEN "refundAmount" IS NULL
    WHEN "resolution" = 'REFUND'::"Resolution"  THEN "refundAmount" IS NOT NULL AND "refundAmount" > 0
    ELSE                                             "refundAmount" IS NULL
  END
)
```

A chain of `OR` conditions has a silent correctness bug. When `resolution IS NULL`, the expression `resolution = 'REFUND'` evaluates to `NULL` in PostgreSQL — not `FALSE`. An `OR` chain containing `NULL` can evaluate to `NULL` overall, which PostgreSQL treats as "constraint not violated". The `CASE` expression short-circuits correctly. This was caught by a failing test before it reached production.

### Why `updateMany` with a status guard for transitions instead of a serialisable transaction

```typescript
await prisma.returnRequest.updateMany({
  where: { id, status: currentStatus, deletedAt: null },
  data: { status: newStatus },
})
```

This is optimistic concurrency control. If another request changes the status first, `count` returns 0 and the caller returns `409 INVALID_TRANSITION`. It prevents double-transitions in concurrent scenarios without the overhead of an explicit serialisable transaction.

### Why URL-based state for the dashboard filters

Storing search, filter, sort and page state in the URL means every view is bookmarkable and survives a page refresh. The Back button returns to the previous filter state. Server Components read `searchParams` and fetch exactly the right data for the initial HTML — no client-side loading spinner on the first paint.

### Why Server Components for data-heavy pages

The dashboard and detail pages fetch data directly from the DAL (no HTTP round-trip), so the page arrives with content rather than a loading spinner. Client Components are used only where interactivity is needed: forms, search input with debounce, transition buttons. After a mutation, `router.refresh()` re-runs the Server Component to get fresh data.

### Why Prisma 7 with a driver adapter

Prisma 7 introduced driver adapters that let you bring your own database driver. This project uses `@prisma/adapter-pg` with the standard `pg` package, which is compatible with Neon's connection pooler and avoids the overhead of Prisma's older Rust query engine for serverless environments.

### Error response format

Every API error returns the same shape:

```json
{ "error": { "code": "INVALID_TRANSITION", "message": "Cannot transition a IN_REVIEW request to OPEN." } }
```

The `code` is machine-readable so the frontend can distinguish between error types. The `message` is surfaced directly to the agent. HTTP status codes are used honestly: `400` for bad input, `404` for not found, `409` for valid-but-refused operations, `500` for the unexpected.

---

## Business rules

All five rules are enforced on the server. The UI reflects what the server allows, but it does not substitute for server enforcement. The API can be tested directly.

**1. Status flow** — Only these transitions are permitted:
```
Open → In Review → Approved → Completed
                 → Rejected
```
Rejected and Completed are terminal. `assertTransitionAllowed()` in the service layer throws `InvalidTransitionError` for any other transition.

**2. Approval needs a resolution** — A request cannot become Approved without a resolution. If Refund, a positive amount is required. If Replacement or Store Credit, no amount may be set. `validateApproval()` enforces this. The database also enforces it via the `ReturnRequest_resolution_refund_check` constraint.

**3. One live request per item** — The partial unique index on `(orderNumber, orderItemId)` with `WHERE deletedAt IS NULL AND status NOT IN ('REJECTED', 'COMPLETED')` makes a concurrent duplicate insert physically impossible.

**4. Locked once decided** — `assertEditable()` refuses edits on Approved, Rejected and Completed requests. Notes can still be added in any status.

**5. Removal** — `assertDeletable()` only allows soft-deletion of Open and Rejected requests. Setting `deletedAt` hides the record from all normal queries while preserving it in the database.

---

## API reference

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/requests` | List with search, filter, sort, pagination |
| `POST` | `/api/requests` | Create — reference generated server-side |
| `GET` | `/api/requests/:id` | Full request with notes in chronological order |
| `PATCH` | `/api/requests/:id` | Edit customer and item details |
| `POST` | `/api/requests/:id/transition` | Change status |
| `POST` | `/api/requests/:id/notes` | Add a note |
| `DELETE` | `/api/requests/:id` | Soft-delete |
| `GET` | `/api/analytics` | Summary metrics, status counts, reason counts, daily counts |

All filtering, sorting and pagination execute in PostgreSQL via Prisma. The `sortBy` field is validated against an allowlist to prevent injection.

---

## What is not implemented

The following were explicitly listed as non-goals in the brief. All core requirements are complete.

| Feature | Reason |
|---|---|
| Customer login or customer portal | Out of scope — internal tool only |
| Authentication and role management | Out of scope for this assignment |
| Actual payment processing | Out of scope |
| Shipping label generation | Out of scope |
| Email / SMS notifications | Out of scope |
| External order-management integrations | Out of scope |

---

## Assumptions

1. **Soft-deleted requests no longer block new requests.** The partial unique index has `WHERE deletedAt IS NULL`. A soft-deleted Open request is excluded from the index, so a new request for the same item is allowed immediately after removal. This matches the expected behaviour — removing a mistaken request should not permanently block a legitimate replacement.

2. **Notes are never edited or deleted.** Notes are an immutable audit trail. Once written, a note cannot be corrected. This is intentional.

3. **No authentication.** The assignment specifies this is an internal agent-facing tool and explicitly lists authentication as a non-goal.

4. **Rejection requires a reason.** The agent must provide a written reason when rejecting a request. This was added as a usability improvement — it creates a clear audit trail and helps customers understand the decision.

5. **All timestamps display in IST (Asia/Kolkata).** The brief does not specify a timezone. Since this is built for an Indian business context, IST is used consistently across all timestamps in both the API responses and the UI.

6. **`refundAmount` stores the gross amount.** There is no tax calculation, currency conversion or payment processing logic.

---

## Hours spent

Approximately **22–24 hours**, including:

- Database schema, constraints, migrations (~3 hrs)
- Backend — validation, service layer, DAL, 7 route handlers (~6 hrs)
- Test suite — 124 tests across 4 files (~4 hrs)
- Frontend — dashboard, create form, detail page, analytics dashboard (~8 hrs)
- Deployment, seed data, responsive fixes, design polish (~3 hrs)

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.5 (App Router) |
| Language | TypeScript 5 (strict mode) |
| Styling | Tailwind CSS 4 |
| Database | PostgreSQL via Neon |
| ORM | Prisma 7 (driver adapter) |
| Validation | Zod 4 |
| Charts | Recharts 2 |
| Testing | Vitest 5 |
| Icons | Lucide React |
| Deployment | Vercel + Neon |
