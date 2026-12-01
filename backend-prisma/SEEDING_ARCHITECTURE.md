# Database Seeding Architecture

## 🎯 Core Principle

**No Default Workspaces or Users** - Each user creates their own workspace on registration.

---

## 📋 What Gets Seeded (Minimal Setup)

### 1. **Permissions** ✅
All system permissions (users.view, users.create, projects.edit, etc.)

**Purpose:** Define what actions can be performed in the system

### 2. **Global Owner Role** (workspaceId: null) ✅
Template role with all permissions

**Purpose:** Used when a user registers and creates their workspace
- User becomes Owner of their workspace
- References this global template for permissions

### 3. **Global Admin Role** (workspaceId: null) ✅
Template role with all permissions

**Purpose:** Template for workspace admins
- Workspace owners can assign this role to other users
- Gives full admin access within that workspace

---

## ❌ What's NOT Seeded

### No Default Workspace
- ❌ No "WS-001" or default workspace
- ✅ Each user creates their own workspace on registration

### No Admin User
- ❌ No `admin@example.com` user
- ✅ Every user logs in with their own email
- ✅ Roles are workspace-specific

### No Workspace-Specific Data
- ❌ No pre-created workstation types
- ❌ No pre-created project roles
- ✅ Created automatically when user creates their workspace

---

## 🔄 User Registration Flow

```
1. User registers (email verification)
   ↓
2. Workspace created (`John's Workspace`)
   ↓
3. User assigned Global Owner Role
   ↓
4. User becomes Owner of their workspace
   ↓
5. Project roles created for this workspace
   ↓
6. Workstation types initialized
```

---

## 🏢 Multi-Tenant Architecture

### Example:

```
User: john@example.com
├── John's Company Workspace
│   └── Role: Owner (full control)
│
├── Invited to: ABC Corp Workspace
│   └── Role: Admin (manages workspace)
│
└── Invited to: XYZ Project Workspace
    └── Role: Developer (team member)
```

**Same user, different roles in different workspaces!**

---

## 🚀 Seeding Commands

### Check if Seeding Needed:
```powershell
Invoke-WebRequest -Uri http://localhost:3003/api/seed/check -Method GET
```

### Run Seeding:
```powershell
Invoke-WebRequest -Uri http://localhost:3003/api/seed/run -Method POST
```

### What Gets Created:
- ✅ Permissions
- ✅ Global Owner Role (template)
- ✅ Global Admin Role (template)
- ✅ **That's it!** Everything else is created per-user/per-workspace

---

## 🎯 Benefits of This Architecture

1. **Clean Database** - No unnecessary default data
2. **True Multi-Tenancy** - Each workspace is isolated
3. **Scalable** - Add users/workspaces without seeding
4. **Flexible Roles** - Users have different roles per workspace
5. **No Admin Dependency** - No hardcoded admin user

---

## 🔐 Role Templates Explained

### Global Roles (workspaceId: null)
These are **TEMPLATES** that define permission sets:
- `Owner` - Full control over workspace
- `Admin` - Administrative access

### How They're Used:
```typescript
// When user registers
const ownerRole = await prisma.role.findFirst({
  where: { name: 'Owner', workspaceId: null }
});

// User gets this role in their workspace
await prisma.user.create({
  roleId: ownerRole.id,
  workspaceId: newWorkspace.id
});
```

**Result:** User has Owner permissions in their specific workspace!

---

## ✅ Summary

**Seed Once:**
- Permissions
- Global role templates (Owner, Admin)

**Create Per-User:**
- Workspaces
- User accounts
- Workspace-specific data

**Perfect SaaS Multi-Tenant Setup!** 🎉

