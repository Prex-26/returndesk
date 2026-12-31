-- Add optional rejection reason to ReturnRequest.
-- Nullable — only set when transitioning to REJECTED.
ALTER TABLE "ReturnRequest" ADD COLUMN "rejectionReason" TEXT;
