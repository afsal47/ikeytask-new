# Complete Seeding List

This document provides a comprehensive list of everything that gets seeded when the database is initialized.

## ✅ Yes, Project Roles ARE Seeded!

Project roles are seeded automatically. See details below.

---

## 📋 Complete Seeding List

### 1. **Permissions** (40 permissions across 9 categories)

#### Projects (5 permissions)
- `projects.view` - View Projects
- `projects.create` - Create Projects
- `projects.edit` - Edit Projects
- `projects.delete` - Delete Projects
- `projects.manage` - Manage Projects

#### Tasks (7 permissions)
- `tasks.view` - View Tasks
- `tasks.create` - Create Tasks
- `tasks.edit` - Edit Tasks
- `tasks.delete` - Delete Tasks
- `tasks.assign` - Assign Tasks
- `tasks.review` - Review Tasks
- `tasks.manage` - Manage Tasks

#### Todos (4 permissions)
- `todos.view` - View Todos
- `todos.create` - Create Todos
- `todos.edit` - Edit Todos
- `todos.delete` - Delete Todos

#### Sprints (5 permissions)
- `sprints.view` - View Sprints
- `sprints.create` - Create Sprints
- `sprints.edit` - Edit Sprints
- `sprints.delete` - Delete Sprints
- `sprints.manage` - Manage Sprints

#### Users (5 permissions)
- `users.view` - View Users
- `users.create` - Create Users
- `users.edit` - Edit Users
- `users.delete` - Delete Users
- `users.manage` - Manage Users

#### Roles (6 permissions)
- `roles.view` - View Roles
- `roles.create` - Create Roles
- `roles.edit` - Edit Roles
- `roles.delete` - Delete Roles
- `roles.manage` - Manage Roles
- `roles.assign` - Assign Roles

#### Workspaces (5 permissions)
- `workspaces.view` - View Workspaces
- `workspaces.create` - Create Workspaces
- `workspaces.edit` - Edit Workspaces
- `workspaces.delete` - Delete Workspaces
- `workspaces.manage` - Manage Workspaces

#### Time Tracking (5 permissions)
- `time.view` - View Time Logs
- `time.create` - Create Time Logs
- `time.edit` - Edit Time Logs
- `time.delete` - Delete Time Logs
- `time.manage` - Manage Time Logs

#### Reports (2 permissions)
- `reports.view` - View Reports
- `reports.export` - Export Reports

#### Settings (3 permissions)
- `settings.view` - View Settings
- `settings.edit` - Edit Settings
- `settings.manage` - Manage Settings

**Total: 40 Permissions**

---

### 2. **Default Tenant**

- **Tenant Code:** `DEFAULT`
- **Tenant Name:** `Default Organization`
- **Email:** `admin@example.com`
- **Status:** `Active`
- **Subscription Tier:** `Pro`
- **Max Users:** `50`
- **Max Projects:** `20`

---

### 3. **Project Roles** ✅ (6 roles per tenant)

These are seeded for **each tenant** in the system:

1. **Team Lead**
   - Description: Team Lead responsible for managing the project team
   - Display Order: 1
   - Status: Active

2. **Developer**
   - Description: Developer working on the project
   - Display Order: 2
   - Status: Active

3. **Designer**
   - Description: Designer working on project UI/UX
   - Display Order: 3
   - Status: Active

4. **QA**
   - Description: Quality Assurance tester
   - Display Order: 4
   - Status: Active

5. **Product Owner**
   - Description: Product Owner managing project requirements
   - Display Order: 5
   - Status: Active

6. **Scrum Master**
   - Description: Scrum Master facilitating agile processes
   - Display Order: 6
   - Status: Active

**Note:** These project roles are created for ALL tenants. If you have multiple tenants, each tenant gets their own set of project roles.

---

### 4. **Default Workspace**

- **Workspace Code:** `WS-001`
- **Workspace Name:** `Default Workspace`
- **Status:** `Active`
- **Tenant:** Linked to default tenant

---

### 5. **Admin Role** (System Role)

- **Name:** `Admin`
- **Description:** Administrator with full system access
- **Status:** `Active`
- **Permissions:** ALL 40 permissions are assigned to this role
- **Tenant:** Linked to default tenant

---

### 6. **Admin User**

- **Username:** `admin`
- **Email:** `admin@example.com`
- **Password:** `Admin@123` (hashed with bcrypt)
- **Old Role:** `Admin`
- **Status:** `Active`
- **Tenant:** Linked to default tenant
- **Workspace:** Linked to default workspace
- **System Role:** Linked to Admin role

---

### 7. **UserWorkspace Entry** (Critical for Access!)

- **User:** Admin user
- **Workspace:** Default workspace (WS-001)
- **Role:** Admin role
- **Default Workspace:** `true`
- **Status:** `Active`
- **Tenant:** Default tenant

**⚠️ This is CRITICAL!** Without this entry, the admin user cannot access any workspaces, even if they exist.

---

### 8. **Workstation Task Types** (11 types)

These are seeded at the workspace level:

1. **Feature** (Development)
   - Color: `#10b981` (Green)
   - Icon: `star`
   - Order: 0

2. **Bug** (Development)
   - Color: `#ef4444` (Red)
   - Icon: `bug`
   - Order: 1

3. **Improvement** (Development)
   - Color: `#f59e0b` (Orange)
   - Icon: `trending-up`
   - Order: 2

4. **Refactor** (Development)
   - Color: `#8b5cf6` (Purple)
   - Icon: `refresh`
   - Order: 3

5. **Operational** (Business)
   - Color: `#3b82f6` (Blue)
   - Icon: `settings`
   - Order: 4

6. **Technical** (Business)
   - Color: `#06b6d4` (Cyan)
   - Icon: `code`
   - Order: 5

7. **Strategic** (Business)
   - Color: `#ec4899` (Pink)
   - Icon: `target`
   - Order: 6

8. **Hiring** (Business)
   - Color: `#14b8a6` (Teal)
   - Icon: `users`
   - Order: 7

9. **Financial** (Business)
   - Color: `#84cc16` (Lime)
   - Icon: `dollar-sign`
   - Order: 8

10. **Meeting** (Business)
    - Color: `#f97316` (Orange)
    - Icon: `calendar`
    - Order: 9

11. **Review** (Business)
    - Color: `#6366f1` (Indigo)
    - Icon: `eye`
    - Order: 10

All task types are:
- **Enabled:** `true`
- **Linked to:** Default workspace

---

### 9. **Workstation Event Types** (6 types)

These are seeded at the workspace level for calendar events:

1. **Meeting**
   - Color: `#f97316` (Orange)
   - Icon: `calendar`
   - Order: 0

2. **Online Call**
   - Color: `#06b6d4` (Cyan)
   - Icon: `phone`
   - Order: 1

3. **Interview**
   - Color: `#14b8a6` (Teal)
   - Icon: `users`
   - Order: 2

4. **Training**
   - Color: `#8b5cf6` (Purple)
   - Icon: `book`
   - Order: 3

5. **Workshop**
   - Color: `#ec4899` (Pink)
   - Icon: `tools`
   - Order: 4

6. **Conference**
   - Color: `#6366f1` (Indigo)
   - Icon: `globe`
   - Order: 5

All event types are:
- **Enabled:** `true`
- **Linked to:** Default workspace

---

## 📊 Summary

| Category | Count | Details |
|----------|-------|---------|
| **Permissions** | 40 | Across 9 categories |
| **Tenants** | 1 | Default tenant |
| **Project Roles** | 6 | Per tenant (Team Lead, Developer, Designer, QA, Product Owner, Scrum Master) |
| **Workspaces** | 1 | Default workspace (WS-001) |
| **System Roles** | 1 | Admin role with all permissions |
| **Users** | 1 | Admin user |
| **UserWorkspace Entries** | 1 | Links admin to workspace |
| **Task Types** | 11 | Workstation-level task types |
| **Event Types** | 6 | Workstation-level event types |
| **TOTAL ITEMS** | **68+** | All essential data for system operation |

---

## 🔄 Seeding Order

The seeding happens in this specific order (important for dependencies):

1. **Permissions** (must be first - other items depend on them)
2. **Default Tenant** (required for everything else)
3. **Project Roles** (must be done before projects can be created)
4. **Default Workspace** (required for users and types)
5. **Admin Role** (requires permissions and tenant)
6. **Admin User** (requires tenant, workspace, and role)
7. **UserWorkspace Entry** (requires user, workspace, and role)
8. **Workstation Task Types** (requires tenant and workspace)
9. **Workstation Event Types** (requires tenant and workspace)

---

## 🎯 What's NOT Seeded (Production)

The following are **NOT** seeded in production (only in development with demo data):

- ❌ Demo users (only admin is created)
- ❌ Demo projects
- ❌ Demo tasks
- ❌ Demo sprints
- ❌ Demo comments
- ❌ Demo time logs

These are only created when:
- `NODE_ENV=development` OR
- `SEED_DEMO_DATA=true`

---

## ✅ Verification

After seeding, you can verify everything was created by:

1. **Check logs** - Should see all ✅ messages
2. **Login as admin** - `admin@example.com` / `Admin@123`
3. **Check permissions** - Should see 40 permissions
4. **Check project roles** - Should see 6 project roles
5. **Check task types** - Should see 11 task types
6. **Check event types** - Should see 6 event types

---

## 🔧 Customization

To customize what gets seeded:

1. **Permissions:** Edit `prisma/seeds/permissions.seed.ts`
2. **Project Roles:** Edit `prisma/seeds/project-roles.seed.ts`
3. **Task Types:** Edit `prisma/constants/shared-constants.ts` → `TASK_TYPE_OPTIONS`
4. **Event Types:** Edit `prisma/constants/shared-constants.ts` → `EVENT_TYPE_OPTIONS`
5. **Default Tenant:** Edit `prisma/constants/shared-constants.ts` → `DEFAULT_TENANT`
6. **Admin User:** Edit `prisma/constants/shared-constants.ts` → `DEFAULT_ADMIN`

---

## 📝 Notes

- All seeding is **idempotent** - safe to run multiple times
- Uses `upsert` operations - won't create duplicates
- Project roles are created for **all tenants** (if you have multiple tenants)
- Task and event types are created at the **workspace level**
- Admin role gets **ALL permissions** automatically
- UserWorkspace entry is **critical** - without it, admin has no access

