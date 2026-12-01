-- Add maxWorkspaces to tenants if missing
ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "maxWorkspaces" INTEGER NOT NULL DEFAULT 2;
ALTER TABLE "tenants" DROP COLUMN IF EXISTS "maxProjects";

-- Ensure workspaces table exists
CREATE TABLE IF NOT EXISTS "workspaces" (
  "id" SERIAL PRIMARY KEY,
  "tenantId" INTEGER NOT NULL,
  "workspaceCode" TEXT NOT NULL DEFAULT 'WS-000',
  "workspaceName" TEXT NOT NULL DEFAULT 'Default Workspace',
  "description" TEXT,
  "status" TEXT NOT NULL DEFAULT 'Active',
  "settings" TEXT,
  "createdDate" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedDate" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workspaces_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "workspaces_tenant_code_key" ON "workspaces"("tenantId","workspaceCode");
CREATE UNIQUE INDEX IF NOT EXISTS "workspaces_tenant_name_key" ON "workspaces"("tenantId","workspaceName");

-- Add workspaceId to users (nullable) and FK
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "workspaceId" INTEGER;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'users_workspaceId_fkey'
  ) THEN
    ALTER TABLE "users"
      ADD CONSTRAINT "users_workspaceId_fkey"
      FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- Ensure unique index on (tenantId, workspaceId, userName)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = current_schema() AND indexname = 'users_tenant_workspace_username_key'
  ) THEN
    CREATE UNIQUE INDEX "users_tenant_workspace_username_key" ON "users"("tenantId", "workspaceId", "userName");
  END IF;
END $$;
