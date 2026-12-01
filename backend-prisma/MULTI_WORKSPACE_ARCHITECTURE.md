# Multi-Workspace Architecture

## 🎯 **Core Concept: One User, Multiple Workspaces, Different Roles**

### ✅ **Correct Architecture**

```
User Table
├── id, email, firstName, lastName
├── NO roleId (deprecated)
└── NO workspaceId (deprecated)

Workspace Table
├── id, workspaceCode, workspaceName
└── ownerId → Points to user who created it

UserWorkspace Table (Junction)
├── userId → Which user
├── workspaceId → Which workspace
├── roleId → Role in THIS workspace
└── defaultWorkspace → User's primary workspace
```

---

## 📊 **Example: Premium User with Multiple Workspaces**

```typescript
User: john@example.com (Premium Customer)

// John OWNS 2 workspaces
Workspace 1: "John's Personal"
  - ownerId: john.id
  - UserWorkspace: { userId: john.id, roleId: OwnerRole.id }

Workspace 2: "John's Company"
  - ownerId: john.id  
  - UserWorkspace: { userId: john.id, roleId: OwnerRole.id }

// John is INVITED to 1 workspace
Workspace 3: "Client ABC"
  - ownerId: client.id (owned by someone else)
  - UserWorkspace: { userId: john.id, roleId: AdminRole.id }

// Result:
// John is OWNER in 2 workspaces
// John is ADMIN in 1 workspace
// Same user, different roles!
```

---

## 🏗️ **Database Schema**

### User Model (Simplified)
```prisma
model User {
  id         Int    @id @default(autoincrement())
  email      String @unique
  firstName  String?
  lastName   String?
  
  // DEPRECATED - Keep for backward compatibility
  workspaceId Int?
  roleId      Int?
  
  // ✅ CORRECT WAY
  userWorkspaces  UserWorkspace[]  // Multiple workspace memberships
  ownedWorkspaces Workspace[] @relation("WorkspaceOwner")  // Workspaces owned
}
```

### Workspace Model
```prisma
model Workspace {
  id            Int    @id @default(autoincrement())
  workspaceCode String @unique
  workspaceName String
  ownerId       Int?   // ✅ Who OWNS this workspace
  
  // Relations
  owner          User? @relation("WorkspaceOwner", fields: [ownerId])
  userWorkspaces UserWorkspace[]  // All members
}
```

### UserWorkspace Model (The Key!)
```prisma
model UserWorkspace {
  id               Int     @id @default(autoincrement())
  userId           Int     // Which user
  workspaceId      Int     // Which workspace
  roleId           Int?    // ✅ Role for THIS user in THIS workspace
  defaultWorkspace Boolean @default(false)  // User's primary workspace
  status           String  @default("Active")
  
  // Relations
  user      User      @relation(fields: [userId])
  workspace Workspace @relation(fields: [workspaceId])
  role      Role?     @relation(fields: [roleId])
  
  @@unique([userId, workspaceId])  // One entry per user-workspace pair
}
```

---

## 🔄 **User Registration Flow**

### Step 1: Create User (No Role/Workspace)
```typescript
const user = await prisma.user.create({
  data: {
    email: "john@example.com",
    firstName: "John",
    lastName: "Doe",
    // NO roleId
    // NO workspaceId
  }
});
```

### Step 2: Create Workspace
```typescript
const workspace = await prisma.workspace.create({
  data: {
    workspaceCode: `WS-${Date.now()}`,
    workspaceName: "John's Workspace",
    ownerId: user.id,  // ✅ John OWNS this workspace
  }
});
```

### Step 3: Create UserWorkspace (Assign Role)
```typescript
await prisma.userWorkspace.create({
  data: {
    userId: user.id,
    workspaceId: workspace.id,
    roleId: ownerRole.id,  // ✅ John is OWNER in his workspace
    defaultWorkspace: true,  // This is John's primary workspace
  }
});
```

---

## 🎟️ **Workspace Invitation Flow**

### When John Invites Sarah to His Workspace:

```typescript
// 1. Sarah registers/exists as a user
const sarah = await prisma.user.findUnique({
  where: { email: "sarah@example.com" }
});

// 2. Create UserWorkspace entry
await prisma.userWorkspace.create({
  data: {
    userId: sarah.id,
    workspaceId: johnsWorkspace.id,  // John's workspace
    roleId: adminRole.id,  // ✅ Sarah is ADMIN in John's workspace
    defaultWorkspace: false,  // Not Sarah's primary workspace
  }
});

// Result:
// - Workspace owner is STILL John (ownerId doesn't change)
// - Sarah now has access with Admin role
// - Sarah can have different roles in different workspaces
```

---

## 🔐 **JWT Token Generation**

### Get Default Workspace from UserWorkspace
```typescript
// ❌ WRONG - Using deprecated User.workspaceId
const payload = {
  sub: user.id,
  email: user.email,
  workspaceId: user.workspaceId,  // Deprecated!
};

// ✅ CORRECT - Get from UserWorkspace
const defaultWorkspace = await prisma.userWorkspace.findFirst({
  where: {
    userId: user.id,
    defaultWorkspace: true,
  }
});

const payload = {
  sub: user.id,
  email: user.email,
  workspaceId: defaultWorkspace?.workspaceId || null,
};
```

---

## 🔍 **Querying User's Workspaces**

### Get All Workspaces for a User
```typescript
const userWorkspaces = await prisma.userWorkspace.findMany({
  where: { userId: user.id, status: 'Active' },
  include: {
    workspace: true,
    role: true,
  }
});

// Result:
[
  { workspace: "John's Personal", role: "Owner" },
  { workspace: "John's Company", role: "Owner" },
  { workspace: "Client ABC", role: "Admin" }
]
```

### Get Workspaces Owned by User
```typescript
const ownedWorkspaces = await prisma.workspace.findMany({
  where: { ownerId: user.id }
});

// Result:
[
  { name: "John's Personal", ownerId: john.id },
  { name: "John's Company", ownerId: john.id }
]
```

---

## 🎯 **Key Benefits**

### 1. **True Multi-Tenancy**
- Users can belong to multiple workspaces
- Each workspace is isolated
- Data is properly separated

### 2. **Flexible Role Assignment**
- Same user, different roles per workspace
- John is Owner in his workspaces
- John is Admin in client's workspace

### 3. **Scalable for Premium Plans**
- Free tier: 1 workspace owned
- Premium tier: Unlimited workspaces owned
- Can be member of unlimited workspaces

### 4. **Clear Ownership**
- `Workspace.ownerId` clearly shows who owns each workspace
- Owner has special privileges (can delete workspace, etc.)
- Members can be added/removed without affecting ownership

---

## ✅ **Migration from Old Architecture**

### Old (Deprecated) Fields:
```typescript
User {
  roleId: Int?       // ❌ One role for all workspaces (wrong!)
  workspaceId: Int?  // ❌ One workspace per user (wrong!)
}
```

### New (Correct) Fields:
```typescript
UserWorkspace {
  roleId: Int?       // ✅ Role per workspace (correct!)
  workspaceId: Int   // ✅ Which workspace (correct!)
}
```

### Keep Deprecated Fields For:
- **Backward Compatibility** - Don't break existing queries
- **Legacy Data** - During migration period
- **Fallback** - If UserWorkspace entry missing

---

## 🚀 **Summary**

| Concept | Implementation |
|---------|----------------|
| **User** | Basic info (email, name) |
| **Workspace** | Has `ownerId` pointing to creator |
| **UserWorkspace** | Assigns roles per workspace |
| **Multiple Workspaces** | User can have many UserWorkspace entries |
| **Different Roles** | Each UserWorkspace can have different roleId |

**Perfect SaaS Multi-Tenant Architecture!** 🎉

