# Workspace Schema Suggestion

## Option 1: Workspace as Top-Level (Recommended)

Workspace replaces Tenant as the main organization unit. Simpler and more common.

### Schema Addition:

```prisma
// ============================================
// WORKSPACE MANAGEMENT
// ============================================

model Workspace {
  id               Int      @id @default(autoincrement())
  workspaceCode    String   @unique
  workspaceName    String
  description      String?
  email            String   @unique
  status           String   @default("Active") // Active, Inactive, Suspended
  subscriptionTier String   @default("Free") // Free, Pro, Enterprise
  maxUsers         Int      @default(10)
  maxProjects      Int      @default(5)
  settings         String? // JSON string for workspace settings
  createdDate      DateTime @default(now())
  updatedDate      DateTime @updatedAt

  // Relations
  users                 User[]
  projects              Project[]
  projectTeamLeads      ProjectTeamLead[]
  projectDevelopers     ProjectDeveloper[]
  tasks                 Task[]
  taskBlockers          TaskBlocker[]
  taskComments          TaskComment[]
  taskReviews           TaskReview[]
  sprints               Sprint[]
  sprintTasks           SprintTask[]
  timeLogs              TimeLog[]
  taskHistory           TaskHistory[]
  workstationTaskTypes  WorkstationTaskType[]
  workstationEventTypes WorkstationEventType[]
  projectTaskTypes      ProjectTaskType[]
  projectEventTypes     ProjectEventType[]
  taskAttachments       TaskAttachment[]

  @@map("workspaces")
}
```

### Changes Needed:

1. **Update User model:**
   - Replace `tenantId` with `workspaceId`
   - Update relation from `Tenant` to `Workspace`

2. **Update Project model:**
   - Replace `tenantId` with `workspaceId`
   - Update relation from `Tenant` to `Workspace`

3. **Update all other models:**
   - Replace `tenantId` with `workspaceId` in all models
   - Update all relations from `Tenant` to `Workspace`

4. **Remove or keep Tenant model:**
   - Option A: Remove Tenant completely
   - Option B: Keep Tenant but make it optional (for backward compatibility)

---

## Option 2: Workspace Contains Tenants (More Complex)

Workspace is above Tenant in hierarchy. Good if you need multi-tenant within workspace.

### Schema Addition:

```prisma
model Workspace {
  id               Int      @id @default(autoincrement())
  workspaceCode    String   @unique
  workspaceName    String
  description      String?
  email            String   @unique
  status           String   @default("Active")
  subscriptionTier String   @default("Free")
  settings         String? // JSON string
  createdDate      DateTime @default(now())
  updatedDate      DateTime @updatedAt

  // Relations
  tenants Tenant[]

  @@map("workspaces")
}

// Update Tenant model to include workspaceId
model Tenant {
  // ... existing fields ...
  workspaceId Int
  workspace   Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  // ... rest of relations ...
}
```

---

## Recommendation: Option 1

**Why Option 1 is better:**
- ✅ Simpler structure
- ✅ More common pattern (Workspace = Organization)
- ✅ Easier to implement
- ✅ Less complex queries
- ✅ Better for most use cases

**When to use Option 2:**
- If you need multiple "tenants" within a workspace
- If you're building a platform where workspaces can have sub-organizations
- If you need complex multi-tenancy

---

## Implementation Steps for Option 1:

1. Add Workspace model
2. Update User: `tenantId` → `workspaceId`
3. Update Project: `tenantId` → `workspaceId`
4. Update all other models: `tenantId` → `workspaceId`
5. Remove Tenant model (or keep for migration)
6. Update all service files to use `workspace` instead of `tenant`
7. Run `npx prisma db push`

---

## Workspace Features to Consider:

- **Settings**: Store workspace preferences (theme, notifications, etc.)
- **Members**: Users belong to workspace
- **Invitations**: Invite users to workspace
- **Roles**: Workspace-level roles (Owner, Admin, Member)
- **Billing**: Workspace subscription management
- **Activity Log**: Track workspace-level activities
