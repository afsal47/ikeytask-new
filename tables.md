# Master Tables - Complete Database Design

## Normalized Approach + Multi-Tenant - All Phases

---

## WHAT IS MULTI-TENANT?

**Multi-tenant means:** Multiple companies use the same app, but their data is completely separate.

**Example:**

- Company A has their own projects, developers, tasks
- Company B has their own projects, developers, tasks
- Both use the same app, but never see each other's data

**Key:** Every table needs a `tenantId` to identify which company owns the data.

---

## PHASE 1: PROJECT SETUP

### TABLE 1: tenants

**Purpose:** Store company information

```
Columns:
- tenantId (PK, Auto-increment)
- tenantCode (string, UNIQUE) ← NEW! User-input unique ID
- tenantName (string) - Company name
- email (string)
- status (string: "Active" OR "Inactive")
- subscriptionTier (string: "Free", "Pro", "Enterprise")
- createdDate (date)
- maxUsers (number) - How many users allowed
- maxProjects (number) - How many projects allowed
```

**Example:**

```
tenantId: 1, tenantCode: "ABC-001", tenantName: "ABC Software Inc", status: "Active"
tenantId: 2, tenantCode: "XYZ-001", tenantName: "XYZ Tech Corp", status: "Active"
tenantId: 3, tenantCode: "TechCorp-2025", tenantName: "Tech Corp Ltd", status: "Active"
```

**What is tenantCode?**

- User-friendly unique identifier for the company
- Examples: "ABC-INC", "COMPANY-001", "TECHCORP-2025"
- Used in URLs, API calls, or company references
- Must be unique across all tenants

---

### TABLE 2: users

**Purpose:** Store all users (Team Leads & Developers) - NOW WITH tenantId

```
Columns:
- userId (PK, Auto-increment)
- tenantId (FK to tenants.tenantId) ← NEW!
- userName (string)
- email (string)
- role (string: "Team Lead", "Developer", "Admin", "Manager")
- status (string: "Active" OR "Inactive")
- createdDate (date)

Unique Index: (tenantId, email) ← Email unique per tenant only
```

**Example:**

```
userId: 1, tenantId: 1, userName: "Team Lead 1", role: "Team Lead", status: "Active"
userId: 2, tenantId: 1, userName: "Developer 1", role: "Developer", status: "Active"
userId: 3, tenantId: 2, userName: "Team Lead X", role: "Team Lead", status: "Active"
userId: 4, tenantId: 2, userName: "Developer X", role: "Developer", status: "Active"
```

---

### TABLE 3: projects

**Purpose:** Store all projects - NOW WITH tenantId

```
Columns:
- projectId (PK, Auto-increment)
- tenantId (FK to tenants.tenantId) ← NEW!
- projectName (string)
- description (string, optional)
- startDate (date)
- endDate (date)
- status (string: "Active", "Completed", "Archived")
- createdDate (date)
- createdBy (FK to users.userId)
```

**Example:**

```
projectId: 1, tenantId: 1, projectName: "Backend API Build"
projectId: 2, tenantId: 1, projectName: "Mobile App"
projectId: 3, tenantId: 2, projectName: "CRM System"
projectId: 4, tenantId: 2, projectName: "Analytics Dashboard"
```

---

### TABLE 4: project_team_leads

**Purpose:** Link projects to team leads - NOW WITH tenantId

```
Columns:
- assignmentId (PK, Auto-increment)
- tenantId (FK to tenants.tenantId) ← NEW!
- projectId (FK to projects.projectId)
- teamLeadId (FK to users.userId)
- assignedDate (date)
- status (string: "Active" OR "Inactive")
```

---

### TABLE 5: project_developers

**Purpose:** Link projects to developers - NOW WITH tenantId

```
Columns:
- assignmentId (PK, Auto-increment)
- tenantId (FK to tenants.tenantId) ← NEW!
- projectId (FK to projects.projectId)
- developerId (FK to users.userId)
- assignedDate (date)
- status (string: "Active" OR "Inactive")
```

---

## PHASE 2: TASK MANAGEMENT

### TABLE 6: tasks

**Purpose:** Store all tasks - NOW WITH tenantId

```
Columns:
- taskId (PK, Auto-increment)
- tenantId (FK to tenants.tenantId) ← NEW!
- projectId (FK to projects.projectId)
- taskTitle (string)
- taskDescription (string, optional)
- taskType (string: "Feature", "Bug", "Improvement", "Refactor")
- priority (string: "High", "Medium", "Low")
- status (string: "Backlog", "In Progress", "Done")
- assignedTo (FK to users.userId)
- assignedBy (FK to users.userId)
- dueDate (date, optional)
- createdDate (date)
- completedDate (date, optional)
```

---

### TABLE 7: task_blockers

**Purpose:** Track blockers between tasks - NOW WITH tenantId

```
Columns:
- blockerId (PK, Auto-increment)
- tenantId (FK to tenants.tenantId) ← NEW!
- blockedTaskId (FK to tasks.taskId)
- blockingTaskId (FK to tasks.taskId)
- reason (string)
- blockerCreatedDate (date)
- blockerResolvedDate (date, optional)
- status (string: "Active" OR "Resolved")
```

---

### TABLE 8: task_comments

**Purpose:** Store comments on tasks - NOW WITH tenantId

```
Columns:
- commentId (PK, Auto-increment)
- tenantId (FK to tenants.tenantId) ← NEW!
- taskId (FK to tasks.taskId)
- userId (FK to users.userId)
- commentText (string)
- createdDate (date)
- updatedDate (date, optional)
```

---

## PHASE 3: SPRINTS & MILESTONES

### TABLE 9: sprints

**Purpose:** Group tasks into sprints - NOW WITH tenantId

```
Columns:
- sprintId (PK, Auto-increment)
- tenantId (FK to tenants.tenantId) ← NEW!
- projectId (FK to projects.projectId)
- sprintName (string)
- sprintDescription (string, optional)
- startDate (date)
- endDate (date)
- status (string: "Planning", "Active", "Completed")
- createdDate (date)
```

---

### TABLE 10: sprint_tasks

**Purpose:** Link tasks to sprints - NOW WITH tenantId

```
Columns:
- assignmentId (PK, Auto-increment)
- tenantId (FK to tenants.tenantId) ← NEW!
- sprintId (FK to sprints.sprintId)
- taskId (FK to tasks.taskId)
- storyPoints (number, optional)
- assignedDate (date)
- status (string: "Active" OR "Removed")
```

---

## PHASE 4: TIME TRACKING & REPORTS

### TABLE 11: time_logs

**Purpose:** Track time spent on tasks - NOW WITH tenantId

```
Columns:
- logId (PK, Auto-increment)
- tenantId (FK to tenants.tenantId) ← NEW!
- taskId (FK to tasks.taskId)
- userId (FK to users.userId)
- hoursSpent (decimal)
- logDate (date)
- description (string, optional)
- createdDate (date)
```

---

### TABLE 12: task_history

**Purpose:** Track all changes to tasks - NOW WITH tenantId

```
Columns:
- historyId (PK, Auto-increment)
- tenantId (FK to tenants.tenantId) ← NEW!
- taskId (FK to tasks.taskId)
- fieldChanged (string)
- oldValue (string)
- newValue (string)
- changedBy (FK to users.userId)
- changedDate (date)
```

---

## MULTI-TENANT SECURITY RULE

**Critical:** Every query MUST include tenantId

**WRONG (Insecure):**

```
SELECT * FROM projects WHERE projectId = 5
```

**CORRECT (Secure):**

```
SELECT * FROM projects WHERE projectId = 5 AND tenantId = 1
```

This ensures:

- Company A can only see their projects
- Company B cannot see Company A's data
- Complete data isolation

---

## DATABASE DIAGRAM (Multi-Tenant)

```
┌──────────────────────────────────────────────────────┐
│                     tenants                          │
│  (Root - identifies which company)                   │
│  - tenantId (PK)                                     │
│  - tenantName                                        │
└──────────────────────────────────────────────────────┘
                        ↓
        ┌───────────────┼───────────────┐
        ↓               ↓               ↓
     users          projects         sprints
  (with tenantId) (with tenantId) (with tenantId)
        ↓               ↓               ↓
   │───┤──────→ tasks ←────┤───│
   │   │      (with         │   │
   │   │      tenantId)     │   │
   │   │         ↓          │   │
   │   └─→ task_blockers ←─┘   │
   │        task_comments       │
   │        time_logs           │
   │        task_history        │
   │        sprint_tasks        │
   └────────────────────────────┘
```

---

## TABLE SUMMARY (Multi-Tenant)

| Phase    | Table Name         | Has tenantId | Purpose               |
| -------- | ------------------ | ------------ | --------------------- |
| **Root** | tenants            | -            | Company information   |
| **1**    | users              | ✅           | Users per company     |
| **1**    | projects           | ✅           | Projects per company  |
| **1**    | project_team_leads | ✅           | Team lead assignments |
| **1**    | project_developers | ✅           | Developer assignments |
| **2**    | tasks              | ✅           | Tasks per company     |
| **2**    | task_blockers      | ✅           | Blockers per company  |
| **2**    | task_comments      | ✅           | Comments per company  |
| **3**    | sprints            | ✅           | Sprints per company   |
| **3**    | sprint_tasks       | ✅           | Sprint assignments    |
| **4**    | time_logs          | ✅           | Time logs per company |
| **4**    | task_history       | ✅           | History per company   |

**Total: 12 tables** (1 root + 11 tenant-aware)

---

## EXAMPLE SCENARIO

**Two Companies Using the App:**

**Company A (tenantId: 1):**

- 2 Team Leads
- 7 Developers
- 3 Projects
- 45 Tasks

**Company B (tenantId: 2):**

- 1 Team Lead
- 5 Developers
- 2 Projects
- 30 Tasks

**Same app, completely separate data** ✅

---

## BENEFITS

✅ **One codebase** - Single app serves multiple companies
✅ **Easy scaling** - Add new companies easily
✅ **Data security** - Complete data isolation per tenant
✅ **Billing** - Track usage per company
✅ **Maintenance** - Update code once for all companies

---

## NEXT STEPS

1. ✅ Review multi-tenant structure
2. ✅ Confirm 12 tables with tenantId in all
3. ✅ Build Phase 1 with multi-tenant support
4. ✅ Add new tables as we reach each phase
