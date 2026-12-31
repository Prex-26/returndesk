# ReturnDesk

An internal returns management tool for a small online store. Support agents raise return requests, review them, decide on a resolution, and close them out — all from a single desk.

**Live application:** `https://your-deployed-url.vercel.app` *(update before submission)*

---

## Table of contents

1. [Quick start](#quick-start)
2. [Environment variables](#environment-variables)
3. [Database setup and migrations](#database-setup-and-migrations)
4. [Seed data](#seed-data)
5. [Running tests](#running-tests)
6. [Project structure](#project-structure)
7. [Architecture](#architecture)
8. [Database design](#database-design)
9. [API reference](#api-reference)
10. [Business rules](#business-rules)
11. [Design decisions](#design-decisions)
12. [Assumptions](#assumptions)
13. [What is not implemented](#what-is-not-implemented)
14. [Hours spent](#hours-spent)

---

## Quick start

```bash
# 1. Clone the repository
git clone <repo-url>
cd returndesk

# 2. Install dependencies
npm install

# 3. Provision a PostgreSQL database (see "Database setup" below for options)
#    Then copy the example env file and set DATABASE_URL to your connection string
cp .env.example .env

# 4. Create all tables, enums and constraints by running the migrations
npx prisma migrate deploy --config prisma7.config.ts

# 5. Generate the Prisma client (run after every schema change too)
npx prisma generate --config prisma7.config.ts

# 6. Seed the database with 31 sample requests
npm run seed

# 7. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (Neon or any Postgres provider) |

A complete `.env.example` is committed to the repository. The real `.env` is git-ignored.

---

## Database setup and migrations

> **Important — Prisma does NOT create the database for you.**
> `prisma migrate deploy` runs SQL against an *existing* PostgreSQL database. It creates the tables, enums, CHECK constraints and indexes defined in the migration files, but the database server and the empty database must already exist before you run it.

### Option A — Neon (recommended, free tier available)

1. Go to [neon.tech](https://neon.tech) and create a free account.
2. Create a new project. Neon automatically creates a default database called `neondb`.
3. On the project dashboard, click **Connect** and copy the connection string. It looks like:
   ```
   postgresql://user:password@ep-xxx-yyy.region.aws.neon.tech/neondb?sslmode=require
   ```
4. Paste it into your `.env` as `DATABASE_URL`.
5. Run the migrations — Prisma will build the full schema inside that database:
   ```bash
   npx prisma migrate deploy --config prisma7.config.ts
   ```

### Option B — Local PostgreSQL with Docker

```bash
# Start a local Postgres container
docker run -d \
  --name returndesk-db \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=returndesk \
  -p 5432:5432 \
  postgres:16

# Set DATABASE_URL in .env
# DATABASE_URL=postgresql://postgres:postgres@localhost:5432/returndesk

# Apply migrations
npx prisma migrate deploy --config prisma7.config.ts
```

### Option C — Any other PostgreSQL provider (Supabase, Railway, Render, etc.)

The only requirement is a standard PostgreSQL connection string. Set `DATABASE_URL` to whatever connection string your provider gives you, then run the migrations as above.

---

### What the migrations create

The project uses **Prisma 7** with a `prisma7.config.ts` config file (not the default `prisma.config.ts`). Pass `--config prisma7.config.ts` to every Prisma CLI command.

```bash
# Apply all pending migrations to an existing database
npx prisma migrate deploy --config prisma7.config.ts

# Create a new migration during development
npx prisma migrate dev --name <migration-name> --config prisma7.config.ts

# Regenerate the Prisma Client after schema changes
npx prisma generate --config prisma7.config.ts
```

**What the migrations create:**

| Migration | What it does |
|---|---|
| `20261230133149_init` | Creates `ReturnRequest` and `Note` tables, enums, the unique reference index, and the `(returnRequestId, createdAt)` index on notes |
| `20261230134220_business_constraints` | Adds three CHECK constraints and the partial unique index that enforces one live request per order item |

---

## Seed data

The seed script inserts 31 realistic return requests covering every status, every reason, and multiple resolution types. Notes are added to 11 of those requests. It is safe to run multiple times — it uses `upsert` on the unique `reference` field, so re-running adds nothing.

```bash
npm run seed
```

The script lives at `prisma/seed.ts` and uses the same Prisma client as the application.

---

## Running tests

```bash
# Run all tests once
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

Tests require a live database (`DATABASE_URL` in `.env`). Every test opens a PostgreSQL transaction in `beforeEach` and rolls it back in `afterEach`, so the real database is never modified.

**Test files:**

| File | What it covers |
|---|---|
| `src/tests/db-constraints.test.ts` | 24 raw-SQL tests verifying every CHECK constraint and the partial unique index directly in the database |
| `src/tests/services/requests.test.ts` | 29 unit tests for the pure service-layer functions — status transitions, approval rules, edit/delete eligibility |
| `src/tests/api/requests.test.ts` | 54 integration tests exercising the DAL against a real database — create, list, search, filter, sort, paginate, edit, transition, notes, soft-delete |

Total: **107 tests, all passing.**

---

## Project structure

```
returndesk/
├── prisma/
│   ├── schema.prisma          # Prisma schema — models and enums
│   ├── seed.ts                # Seed script
│   └── migrations/            # Applied SQL migrations
├── src/
│   ├── app/
│   │   ├── api/requests/      # Route handlers (REST API)
│   │   ├── requests/          # UI pages (dashboard, create, detail)
│   │   ├── layout.tsx
│   │   └── globals.css        # Tailwind v4 + Frido design tokens
│   ├── components/
│   │   ├── dashboard/         # RequestsTable, SearchAndFilters, PaginationBar
│   │   ├── requests/          # CreateRequestForm, EditRequestPanel,
│   │   │                      #   NotesPanel, TransitionPanel, DeleteButton
│   │   └── ui/                # StatusBadge, ReasonBadge
│   ├── lib/
│   │   ├── dal/requests.ts    # Data access layer — all Prisma queries
│   │   ├── services/requests.ts # Business rules — pure functions
│   │   ├── db.ts              # Prisma client singleton
│   │   ├── errors.ts          # HTTP error helpers + domain error classes
│   │   ├── reference.ts       # Reference generation (RTN-XXXXXXXX)
│   │   ├── types.ts           # Shared serialised types, display helpers
│   │   └── validation.ts      # Zod v4 schemas for all API inputs
│   └── tests/                 # Vitest test suites
├── .env.example
├── prisma7.config.ts
└── vitest.config.mts
```

---

## Architecture

```
Browser
  │
  ├─ Server Components (Next.js App Router)
  │    Read data directly from the DAL (no HTTP round-trip for initial render)
  │    Pass serialised data to Client Components via props
  │
  └─ Client Components
       Call the REST API via fetch() for mutations
       Call router.refresh() to re-run the Server Component after each mutation
         │
         ▼
   Route Handlers  (/api/requests/*)
       Validate input with Zod schemas
       Catch domain errors and map them to HTTP responses
         │
         ▼
   Service Layer  (src/lib/services/requests.ts)
       Pure functions — no I/O, no HTTP
       Throws domain errors (InvalidTransitionError, LockedError, …)
         │
         ▼
   Data Access Layer  (src/lib/dal/requests.ts)
       All Prisma queries in one place
       Serialises Decimal → number before returning
         │
         ▼
   PostgreSQL (Neon)
       Enums, CHECK constraints, partial unique index
```

**Why this structure?**

- Route handlers stay thin — they only parse HTTP input and format HTTP output.
- Business rules live exclusively in the service layer, making them testable without a web server.
- The DAL is the only place that talks to the database, so queries are easy to find and change.
- Server Components eliminate the "loading spinner on first paint" problem for read-heavy pages like the dashboard and detail view.

---

## Database design

### Models

**ReturnRequest**

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `reference` | `text` | Unique, server-generated (`RTN-XXXXXXXX`) |
| `customerName` | `text` | Required |
| `customerEmail` | `text?` | Optional |
| `customerPhone` | `text?` | Optional |
| `orderNumber` | `text` | Required |
| `orderItemId` | `text` | Required |
| `itemName` | `text` | Required |
| `quantity` | `int` | CHECK > 0 |
| `reason` | `ReturnReason` | Enum |
| `status` | `ReturnStatus` | Default `OPEN` |
| `resolution` | `Resolution?` | Nullable until approval |
| `refundAmount` | `decimal(10,2)?` | CHECK > 0 when present |
| `createdAt` | `timestamptz` | Auto |
| `updatedAt` | `timestamptz` | Auto-updated |
| `deletedAt` | `timestamptz?` | Nullable — soft deletion |

**Note**

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `content` | `text` | Required |
| `createdAt` | `timestamptz` | Auto |
| `returnRequestId` | `uuid` | Foreign key to `ReturnRequest` |

### Database constraints

Three CHECK constraints are enforced at the database level, independent of application code:

```sql
-- 1. Quantity must be positive
CHECK ("quantity" > 0)

-- 2. Refund amount must be positive when present
CHECK ("refundAmount" IS NULL OR "refundAmount" > 0)

-- 3. Resolution / refundAmount consistency
-- Uses CASE (not OR chains) because NULL = 'REFUND' evaluates to NULL in
-- PostgreSQL, which is treated as "not violated" — a silent data integrity bug.
CHECK (
  CASE
    WHEN "resolution" IS NULL                   THEN "refundAmount" IS NULL
    WHEN "resolution" = 'REFUND'::"Resolution"  THEN "refundAmount" IS NOT NULL AND "refundAmount" > 0
    ELSE                                             "refundAmount" IS NULL
  END
)
```

### Partial unique index

```sql
CREATE UNIQUE INDEX "ReturnRequest_live_order_item_key"
  ON "ReturnRequest"("orderNumber", "orderItemId")
  WHERE "deletedAt" IS NULL
    AND "status" NOT IN ('REJECTED', 'COMPLETED');
```

A request is considered **live** when it is not soft-deleted and not in a terminal status. The index allows a new request for the same order item once the previous one is closed out or removed.

### Enums

| Enum | Values |
|---|---|
| `ReturnStatus` | `OPEN`, `IN_REVIEW`, `APPROVED`, `REJECTED`, `COMPLETED` |
| `ReturnReason` | `DAMAGED`, `WRONG_ITEM`, `SIZE_ISSUE`, `NOT_AS_DESCRIBED`, `CHANGED_MIND` |
| `Resolution` | `REFUND`, `REPLACEMENT`, `STORE_CREDIT` |

---

## API reference

All endpoints are under `/api`. All errors follow the same shape:

```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable explanation." } }
```

| Code | HTTP | Meaning |
|---|---|---|
| `INVALID_INPUT` | 400 | Validation failed |
| `INVALID_APPROVAL` | 400 | Approval data invalid |
| `NOT_FOUND` | 404 | Request does not exist or is soft-deleted |
| `DUPLICATE_REQUEST` | 409 | Live request already exists for this order item |
| `INVALID_TRANSITION` | 409 | Status transition not permitted |
| `LOCKED` | 409 | Request details locked after decision |
| `NOT_REMOVABLE` | 409 | Only OPEN or REJECTED requests can be removed |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

### Endpoints

#### `GET /api/requests`

Returns a paginated list. All filtering, sorting and pagination execute in PostgreSQL.

**Query parameters:**

| Parameter | Type | Default | Description |
|---|---|---|---|
| `q` | string | — | Search in customer name, email, order number, reference |
| `status` | enum | — | Filter by `ReturnStatus` |
| `reason` | enum | — | Filter by `ReturnReason` |
| `sortBy` | enum | `createdAt` | `createdAt \| updatedAt \| reference \| customerName \| orderNumber \| itemName \| status \| reason` |
| `sortOrder` | `asc \| desc` | `desc` | Sort direction |
| `page` | integer | `1` | Page number |
| `pageSize` | integer | `20` | Records per page (max 100) |

**Response `200`:**

```json
{
  "data": [ { ...request fields, no notes } ],
  "pagination": { "page": 1, "pageSize": 20, "total": 150, "totalPages": 8 }
}
```

#### `POST /api/requests`

Creates a new request. The `reference` is generated server-side and must not be sent by the client.

**Body:** `customerName` (required), `customerEmail?`, `customerPhone?`, `orderNumber` (required), `orderItemId` (required), `itemName` (required), `quantity` (required, integer > 0), `reason` (required, enum).

**Response `201`:** Full request object including empty `notes` array.

#### `GET /api/requests/:id`

Returns the full request with all notes in chronological order. Returns `404` for soft-deleted requests.

#### `PATCH /api/requests/:id`

Updates editable fields. Any subset of fields may be sent. Nullable fields (`customerEmail`, `customerPhone`) accept `null` to clear the value. Returns `409 LOCKED` if the request is `APPROVED`, `REJECTED`, or `COMPLETED`.

#### `POST /api/requests/:id/transition`

Changes the request status.

**Body:** `status` (required), `resolution?` (required when transitioning to `APPROVED`), `refundAmount?` (required when resolution is `REFUND`).

**Permitted transitions:**

```
OPEN → IN_REVIEW → APPROVED → COMPLETED
                 → REJECTED
```

All other transitions return `409 INVALID_TRANSITION`.

#### `POST /api/requests/:id/notes`

Adds a note. Notes can be added in every status. Returns `404` for soft-deleted requests.

**Body:** `content` (required, non-empty string).

**Response `201`:** `{ id, content, createdAt, returnRequestId }`

#### `DELETE /api/requests/:id`

Soft-deletes the request. Only `OPEN` or `REJECTED` requests can be removed. Returns `204` on success, `409 NOT_REMOVABLE` otherwise.

---

## Business rules

All five rules are enforced on the server. Hiding a button in the UI is not enforcement — the API rejects illegal operations directly.

### 1. Status flow

Only these transitions are legal:

```
OPEN → IN_REVIEW → APPROVED → COMPLETED
                 → REJECTED
```

`REJECTED` and `COMPLETED` are terminal. No transition out of them is possible.

**Implementation:** `assertTransitionAllowed()` in `src/lib/services/requests.ts`. The transition endpoint also uses `updateMany` with the current status as a guard (`WHERE status = currentStatus`) to prevent concurrent double-transitions.

### 2. Approval needs a resolution

Transitioning to `APPROVED` requires:
- A `resolution` (`REFUND`, `REPLACEMENT`, or `STORE_CREDIT`).
- If `REFUND`: a positive `refundAmount`.
- If `REPLACEMENT` or `STORE_CREDIT`: `refundAmount` must be absent or null.

**Implementation:** `validateApproval()` in the service layer. The database also enforces this via the `ReturnRequest_resolution_refund_check` constraint.

### 3. One live request per order item

A customer cannot have two active requests for the same `(orderNumber, orderItemId)` pair. Once the previous request is `REJECTED` or `COMPLETED` (or soft-deleted), a new one is allowed.

**Implementation:** A partial unique index in PostgreSQL. Concurrent attempts to create a duplicate hit the unique constraint and are caught as `P2002` errors, which the DAL maps to `DuplicateRequestError → 409`.

### 4. Locked once decided

Once a request reaches `APPROVED`, `REJECTED`, or `COMPLETED`, its customer and item details cannot be edited.

**Implementation:** `assertEditable()` in the service layer checks the status before any update. The API returns `409 LOCKED`.

### 5. Removal rules

Only `OPEN` or `REJECTED` requests may be soft-deleted. The record is never physically deleted — `deletedAt` is set, and all normal reads and list queries exclude soft-deleted rows.

**Implementation:** `assertDeletable()` in the service layer. The DAL adds `deletedAt: null` to every `findById` and `listRequests` query.

---

## Design decisions

### Why a layered architecture instead of logic in route handlers?

Route handlers handle exactly one concern: mapping an HTTP request to an HTTP response. Business rules in route handlers get duplicated, are harder to test, and can't be called from non-HTTP contexts (seed scripts, background jobs). The service layer is a clean, testable boundary.

### Why `updateMany` with a status guard for transitions instead of a serialisable transaction?

```typescript
await prisma.returnRequest.updateMany({
  where: { id, status: currentStatus, deletedAt: null },
  data: { status: newStatus },
})
```

This is an optimistic concurrency control pattern. If another request changed the status between the read and the write, `count` returns 0 and the caller returns `409`. It avoids the overhead of a serialisable transaction for a low-conflict operation in an internal tool.

### Why a partial unique index instead of an application-level duplicate check?

An application-level check has a race condition: two requests can read "no duplicate exists" at the same moment, then both insert. The database index makes this physically impossible. This is exactly the kind of constraint that belongs in the database, not the application.

### Why the `CASE` expression in the resolution/refundAmount CHECK constraint?

A chain of `OR` conditions has a silent correctness bug in PostgreSQL. When `resolution IS NULL`, the expression `resolution = 'REFUND'` evaluates to `NULL` (not `FALSE`), and an `OR` chain containing `NULL` can evaluate to `NULL` overall — which PostgreSQL treats as "constraint not violated". The `CASE` expression short-circuits correctly: the first `WHEN` explicitly handles the `NULL` branch.

This was caught by a failing test before it reached production.

### Why URL-based state for dashboard filters?

Storing search, filter, sort and page state in the URL means every view is bookmarkable, shareable and survives a page refresh. It also eliminates a layer of React state management on the client: the URL is the source of truth, and changing it triggers a full server-side re-render with fresh data from the database.

### Why Server Components for the dashboard and detail pages?

The initial render fetches data directly from the DAL (no HTTP round-trip), so the page arrives with content rather than a loading spinner. Client Components are used only where interactivity is required (forms, search input, transition buttons). After a mutation, `router.refresh()` re-runs the Server Component to get fresh data.

### Why not mock the database in tests?

Mocking Prisma would test the wrong thing. The business rules depend on what the database actually enforces — the CHECK constraints, the partial unique index, and enum validation all exist in the database, not in the ORM. Testing against a real database (with per-test transaction rollbacks for isolation) verifies that the application and the database agree on the rules.

### Why Prisma 7 with a driver adapter?

Prisma 7 introduces driver adapters that let you bring your own database driver. This project uses `@prisma/adapter-pg` with the `pg` package, which is compatible with Neon's standard PostgreSQL connection pooler and avoids the latency overhead of Prisma's older Rust query engine for serverless environments.

### How the reference is generated

```
RTN-XXXXXXXX   (8 alphanumeric characters, excluding 0/O/1/I to avoid visual confusion)
```

The backend generates a random token and checks the database for a collision. If there is one (extremely rare), it retries up to 10 times. The unique constraint on `reference` is the final safety net.

---

## Assumptions

1. **Soft-deleted requests no longer block new requests.** A soft-deleted `OPEN` request is not in a terminal status, but `deletedAt IS NOT NULL` excludes it from the partial unique index. This means removing an `OPEN` request allows a new request for the same item to be created immediately. This matches user expectations — if the original request was a mistake, it should not permanently block a legitimate replacement.

2. **Notes are never edited or deleted.** Notes are an immutable audit trail. Once written, a note cannot be corrected. This is intentional — notes provide a trustworthy history of what was decided and when.

3. **No authentication.** This is an internal agent-facing tool. The assignment brief does not require authentication, and implementing it would not demonstrate anything beyond the stated scope.

4. **Resolution is set exactly once, at approval.** The only time `resolution` and `refundAmount` are written is when transitioning to `APPROVED`. They cannot be changed afterwards (the request is locked). If the wrong resolution was selected, the request must be rejected and a new one raised.

5. **`refundAmount` stores the gross amount.** There is no tax calculation, currency conversion, or payment processing logic. The amount is whatever the agent enters.

---

## What is not implemented

The following were explicitly listed as non-goals in the assignment brief. All core requirements are complete.

| Feature | Reason not built |
|---|---|
| Customer login or customer portal | Out of scope — internal tool only |
| Authentication and role management | Out of scope for this assignment |
| Actual payment processing | Out of scope |
| Shipping label generation | Out of scope |
| Email / SMS notifications | Out of scope |
| External order-management integrations | Out of scope |

---

## Hours spent

Approximately **22–24 hours**, broken down roughly as:

| Phase | Hours |
|---|---|
| Database schema, constraints, migrations | ~3 |
| Backend (DAL, services, route handlers, error handling) | ~7 |
| Validation schemas and testing infrastructure | ~2 |
| Test suite (107 tests) | ~4 |
| Frontend (dashboard, create form, detail page) | ~6 |
| Design system implementation (Frido) | ~2 |

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.5.3 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| Database | PostgreSQL via Neon |
| ORM | Prisma 7 (driver adapter pattern) |
| Validation | Zod 4 |
| Testing | Vitest 5 |
| Icons | Lucide React |
| Deployment | Vercel |
