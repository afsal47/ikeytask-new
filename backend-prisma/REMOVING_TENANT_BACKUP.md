# Removing Tenant Model - Architecture Change

## Date: 2026-01-08

## Reason
We're moving from a **Multi-Tenant** to a **Workspace-Centric** architecture because:
- Each user creates their own workspace(s)
- Users can join multiple workspaces
- Permissions are workspace-scoped, not tenant-scoped
- Tenant adds unnecessary complexity

## Changes

### Before (Multi-Tenant):
```
Tenant (Company) → Has Many Users → Has Many Workspaces
- tenantId everywhere
- Complex data isolation
- Permissions at tenant level
```

### After (Workspace-Centric):
```
User → Owns/Joins Multiple Workspaces
- workspaceId everywhere
- Simple data isolation per workspace
- Permissions per workspace
```

## What Gets Removed:
1. `Tenant` model
2. `tenantId` field from ALL models
3. `tenantCode` login parameter
4. Tenant creation logic in auth
5. Tenant-based queries

## What Stays:
1. `Workspace` model (primary boundary)
2. `workspaceId` (data isolation key)
3. `UserWorkspace` (user-workspace membership)
4. Workspace-scoped roles & permissions

## Migration Steps:
1. Remove Tenant model from schema
2. Remove tenantId from all models
3. Update auth logic
4. Update all services
5. Run migration


