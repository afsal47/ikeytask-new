-- One-time data fix: normalize legacy task status "Completed" to "Done"
-- Task statuses are: Scheduled, In Progress, Done
UPDATE "tasks"
SET "status" = 'Done'
WHERE "status" = 'Completed';
