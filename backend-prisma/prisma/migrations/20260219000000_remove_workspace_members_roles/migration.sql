-- DropForeignKey
ALTER TABLE "project_invitations" DROP CONSTRAINT "project_invitations_roleId_fkey";

-- DropForeignKey
ALTER TABLE "role_permissions" DROP CONSTRAINT "role_permissions_permissionId_fkey";

-- DropForeignKey
ALTER TABLE "role_permissions" DROP CONSTRAINT "role_permissions_roleId_fkey";

-- DropForeignKey
ALTER TABLE "roles" DROP CONSTRAINT "roles_workspaceId_fkey";

-- DropForeignKey
ALTER TABLE "user_workspaces" DROP CONSTRAINT "user_workspaces_roleId_fkey";

-- DropForeignKey
ALTER TABLE "user_workspaces" DROP CONSTRAINT "user_workspaces_userId_fkey";

-- DropForeignKey
ALTER TABLE "user_workspaces" DROP CONSTRAINT "user_workspaces_workspaceId_fkey";

-- DropForeignKey
ALTER TABLE "users" DROP CONSTRAINT "users_roleId_fkey";

-- DropForeignKey
ALTER TABLE "workspace_invitations" DROP CONSTRAINT "workspace_invitations_invitedBy_fkey";

-- DropForeignKey
ALTER TABLE "workspace_invitations" DROP CONSTRAINT "workspace_invitations_roleId_fkey";

-- DropForeignKey
ALTER TABLE "workspace_invitations" DROP CONSTRAINT "workspace_invitations_workspaceId_fkey";

-- AlterTable
ALTER TABLE "project_invitations" DROP COLUMN "roleId";

-- AlterTable
ALTER TABLE "users" DROP COLUMN "roleId";

-- DropTable
DROP TABLE "role_permissions";

-- DropTable
DROP TABLE "roles";

-- DropTable
DROP TABLE "user_workspaces";

-- DropTable
DROP TABLE "workspace_invitations";
