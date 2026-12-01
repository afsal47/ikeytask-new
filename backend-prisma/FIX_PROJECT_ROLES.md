# Fix: Project Roles Not Showing When Adding Members

## Problem
When adding a member to a project, the project roles dropdown is empty. This happens because project roles weren't seeded for tenant 5 (or any tenant created after initial seeding).

## Solution Implemented

### 1. **Updated Tenant Registration**
When a new tenant is registered, project roles are now automatically seeded for that tenant.

### 2. **Updated Auto-Seeding Service**
The seeding service now ensures project roles exist for ALL tenants on startup, not just during initial seeding.

## What Was Fixed

1. **`auth.service.ts`** - Added `seedProjectRolesForTenant()` method that seeds project roles when a new tenant is registered
2. **`seeding.service.ts`** - Added `ensureProjectRolesForAllTenants()` method that runs on startup to ensure all tenants have project roles

## Immediate Fix for Existing Tenants

If you have existing tenants (like tenant 5) that don't have project roles, you can:

### Option 1: Restart Server with Auto-Seeding (Recommended)
If `AUTO_SEED_ON_STARTUP=true` is set, the server will automatically seed project roles for all tenants on startup.

### Option 2: Run Seed Manually
```bash
# This will seed project roles for ALL tenants
NODE_ENV=production npm run db:seed:prod
```

### Option 3: Manual SQL Fix
If you need to quickly fix tenant 5, run this SQL:

```sql
-- Replace tenant_id with 5 (or your tenant ID)
INSERT INTO project_roles ("tenantId", name, description, status, "displayOrder")
VALUES 
  (5, 'Team Lead', 'Team Lead responsible for managing the project team', 'Active', 1),
  (5, 'Developer', 'Developer working on the project', 'Active', 2),
  (5, 'Designer', 'Designer working on project UI/UX', 'Active', 3),
  (5, 'QA', 'Quality Assurance tester', 'Active', 4),
  (5, 'Product Owner', 'Product Owner managing project requirements', 'Active', 5),
  (5, 'Scrum Master', 'Scrum Master facilitating agile processes', 'Active', 6)
ON CONFLICT ("tenantId", name) DO NOTHING;
```

## Verification

After the fix, verify project roles exist:

1. **Check API Response:**
   ```bash
   GET /api/projects/roles/available
   ```
   Should return 6 project roles for your tenant.

2. **Check Database:**
   ```sql
   SELECT * FROM project_roles WHERE "tenantId" = 5 AND status = 'Active';
   ```
   Should return 6 rows.

3. **Test in Frontend:**
   - Go to a project
   - Click "Add Member"
   - The "Role" dropdown should show 6 options:
     - Team Lead
     - Developer
     - Designer
     - QA
     - Product Owner
     - Scrum Master

## What Gets Seeded

For each tenant, 6 project roles are created:

1. **Team Lead** (displayOrder: 1)
2. **Developer** (displayOrder: 2)
3. **Designer** (displayOrder: 3)
4. **QA** (displayOrder: 4)
5. **Product Owner** (displayOrder: 5)
6. **Scrum Master** (displayOrder: 6)

All roles have `status: 'Active'` and are ordered by `displayOrder`.

## Future Prevention

- ✅ New tenants automatically get project roles when registered
- ✅ Auto-seeding ensures all tenants have project roles on startup
- ✅ Seeding is idempotent (safe to run multiple times)







