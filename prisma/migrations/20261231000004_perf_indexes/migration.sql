-- Performance indexes for the most common dashboard queries.

-- Default sort: createdAt DESC WHERE deletedAt IS NULL
-- Without this, Postgres does a full table scan + sort for every dashboard load.
CREATE INDEX CONCURRENTLY "ReturnRequest_createdAt_idx"
  ON "ReturnRequest"("createdAt" DESC)
  WHERE "deletedAt" IS NULL;

-- Status filter: WHERE status = ? AND deletedAt IS NULL
CREATE INDEX CONCURRENTLY "ReturnRequest_status_idx"
  ON "ReturnRequest"("status")
  WHERE "deletedAt" IS NULL;

-- Reason filter: WHERE reason = ? AND deletedAt IS NULL
CREATE INDEX CONCURRENTLY "ReturnRequest_reason_idx"
  ON "ReturnRequest"("reason")
  WHERE "deletedAt" IS NULL;
