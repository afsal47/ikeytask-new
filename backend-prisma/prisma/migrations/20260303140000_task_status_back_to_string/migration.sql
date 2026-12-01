-- Revert task status from PostgreSQL enum to text so Prisma client (String) and DB agree.
-- Preserves existing values: Scheduled, In Progress, Done.

ALTER TABLE "tasks" ADD COLUMN "status_text" TEXT;

UPDATE "tasks" SET "status_text" = "status"::text;

ALTER TABLE "tasks" DROP COLUMN "status";

DROP TYPE "TaskStatus";

ALTER TABLE "tasks" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'Scheduled';

UPDATE "tasks" SET "status" = COALESCE("status_text", 'Scheduled');

ALTER TABLE "tasks" DROP COLUMN "status_text";
