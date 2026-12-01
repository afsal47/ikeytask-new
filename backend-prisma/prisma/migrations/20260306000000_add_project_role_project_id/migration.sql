-- AlterTable: add projectId to project_roles (project-scoped roles)
ALTER TABLE "project_roles" ADD COLUMN IF NOT EXISTS "projectId" INTEGER;

-- AddForeignKey (projectId references projects.id)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'project_roles_projectId_fkey'
  ) THEN
    ALTER TABLE "project_roles" ADD CONSTRAINT "project_roles_projectId_fkey"
      FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- CreateIndex: unique (projectId, name) for project-scoped role names
CREATE UNIQUE INDEX IF NOT EXISTS "project_roles_projectId_name_key" ON "project_roles"("projectId", "name");
