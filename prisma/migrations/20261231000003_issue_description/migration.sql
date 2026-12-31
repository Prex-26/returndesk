-- Free-text description of the issue, written by the agent at creation time.
-- Used to inform the resolution decision (refund vs replacement vs store credit).
ALTER TABLE "ReturnRequest" ADD COLUMN "issueDescription" TEXT;
