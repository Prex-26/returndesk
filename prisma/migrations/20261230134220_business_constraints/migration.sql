-- Enforce quantity > 0
ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_quantity_check"
  CHECK ("quantity" > 0);

-- Enforce refund amount is positive when present
ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_refundAmount_positive_check"
  CHECK ("refundAmount" IS NULL OR "refundAmount" > 0);

-- Enforce resolution / refundAmount consistency:
--   no resolution      → refundAmount must be NULL
--   REFUND             → refundAmount must be NOT NULL and > 0
--   REPLACEMENT        → refundAmount must be NULL
--   STORE_CREDIT       → refundAmount must be NULL
--
-- Uses CASE rather than a chain of OR-NULLs so that NULL resolution with a
-- non-NULL refundAmount evaluates to FALSE (rejected) instead of NULL (allowed).
ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_resolution_refund_check" CHECK (
  CASE
    WHEN "resolution" IS NULL                     THEN "refundAmount" IS NULL
    WHEN "resolution" = 'REFUND'::"Resolution"    THEN "refundAmount" IS NOT NULL AND "refundAmount" > 0
    ELSE                                               "refundAmount" IS NULL
  END
);

-- One live request per (orderNumber, orderItemId).
-- A request is live when it is not soft-deleted and not in a terminal status.
CREATE UNIQUE INDEX "ReturnRequest_live_order_item_key"
  ON "ReturnRequest"("orderNumber", "orderItemId")
  WHERE "deletedAt" IS NULL
    AND "status" NOT IN ('REJECTED', 'COMPLETED');