-- Add nullable statusAtCreation to Note.
-- Nullable so existing notes (seed data) are unaffected and display gracefully.
ALTER TABLE "Note" ADD COLUMN "statusAtCreation" "ReturnStatus";
