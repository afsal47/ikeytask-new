# Task Code Feature - Unique Task Identifiers

## Overview
Added unique task codes (e.g., `TASK-001`, `TASK-002`) to every task for better identification, tracking, and communication.

## Changes Implemented

### 1. Database Schema Update
**File**: `backend-prisma/prisma/schema.prisma`

Added `taskCode` field to Task model:
```prisma
model Task {
  id              Int       @id @default(autoincrement())
  tenantId        Int
  projectId       Int
  taskCode        String    @unique // Auto-generated unique code
  taskTitle       String
  // ... other fields
}
```

**Field Details**:
- **Type**: String
- **Constraint**: UNIQUE (no duplicates allowed)
- **Format**: `TASK-001`, `TASK-002`, `TASK-003`, etc.
- **Auto-generated**: Backend generates code on task creation

### 2. Frontend Interface Update
**File**: `frontend-angular/src/app/core/services/task.service.ts`

Added `taskCode` to Task interface:
```typescript
export interface Task {
  id: number;
  projectId: number;
  taskCode?: string; // Unique task code like TASK-001
  taskTitle: string;
  // ... other fields
}
```

### 3. Task Detail Panel Display
**Files**: 
- `task-detail-panel.component.html`
- `task-detail-panel.component.scss`

**Visual Display**:
- Task code appears above the task title
- Styled as a badge with monospace font
- Gray background with border
- Format: `TASK-001`

**Example**:
```
┌────────────────────────────┐
│  TASK-001                  │ ← Task Code Badge
│  Design Homepage Layout    │ ← Task Title
└────────────────────────────┘
```

### 4. Enhanced Notifications
**File**: `task-detail-panel.component.ts`

**Notification Format**:
- **Timer Start**: `"Timer started for [TASK-001] Design Homepage"`
- **Timer Conflict**: `"Timer is already running for TASK-002 - Create API. Please stop that timer first."`

**Benefits**:
- Instantly identify which task the notification refers to
- No confusion with similar task names
- Professional, clear communication

## Task Code Generation (Backend Implementation Required)

### Recommended Backend Logic

```javascript
async function generateTaskCode() {
  // Option 1: Sequential numbering
  const lastTask = await db.task.findFirst({
    orderBy: { id: 'desc' }
  });
  
  const nextNumber = lastTask ? lastTask.id + 1 : 1;
  const taskCode = `TASK-${String(nextNumber).padStart(3, '0')}`;
  
  return taskCode;
}

// Option 2: Project-specific codes
async function generateProjectTaskCode(projectId) {
  const projectCode = await getProjectCode(projectId); // e.g., "PROJ"
  const taskCount = await db.task.count({
    where: { projectId }
  });
  
  const nextNumber = taskCount + 1;
  const taskCode = `${projectCode}-${String(nextNumber).padStart(3, '0')}`;
  // Results in: PROJ-001, PROJ-002, etc.
  
  return taskCode;
}

// Option 3: Tenant + Project specific
async function generateTenantProjectTaskCode(tenantId, projectId) {
  const tenantCode = await getTenantCode(tenantId); // e.g., "ABC"
  const projectCode = await getProjectCode(projectId); // e.g., "WEB"
  const taskCount = await db.task.count({
    where: { tenantId, projectId }
  });
  
  const nextNumber = taskCount + 1;
  const taskCode = `${tenantCode}-${projectCode}-${String(nextNumber).padStart(3, '0')}`;
  // Results in: ABC-WEB-001, ABC-WEB-002, etc.
  
  return taskCode;
}
```

### Implementation Steps

1. **Run Prisma Migration**:
```bash
cd backend-prisma
npx prisma migrate dev --name add_task_code
```

2. **Update Task Creation Endpoint**:
```typescript
// In your task controller/service
async createTask(data) {
  // Generate unique task code
  const taskCode = await generateTaskCode();
  
  // Create task with code
  const task = await prisma.task.create({
    data: {
      ...data,
      taskCode
    }
  });
  
  return task;
}
```

3. **Handle Existing Tasks** (if any):
```typescript
// Migration script to add codes to existing tasks
async function addCodesToExistingTasks() {
  const tasks = await prisma.task.findMany({
    where: { taskCode: null },
    orderBy: { id: 'asc' }
  });
  
  for (let i = 0; i < tasks.length; i++) {
    const taskCode = `TASK-${String(i + 1).padStart(3, '0')}`;
    await prisma.task.update({
      where: { id: tasks[i].id },
      data: { taskCode }
    });
  }
}
```

## Code Format Options

### Option 1: Simple Sequential (Recommended for MVP)
```
TASK-001
TASK-002
TASK-003
```
**Pros**: Simple, easy to implement
**Cons**: No context about project/tenant

### Option 2: Project-Specific
```
BACKEND-001
BACKEND-002
MOBILE-001
MOBILE-002
```
**Pros**: Shows which project
**Cons**: Requires project code

### Option 3: Full Context
```
ABC-BACKEND-001
ABC-MOBILE-001
XYZ-WEB-001
```
**Pros**: Complete identification (tenant + project)
**Cons**: Longer codes

## Display Examples

### Task Detail Panel
```
┌──────────────────────────────────────┐
│  TASK-001                            │
│  Design Homepage Layout              │
│                                      │
│  Status: In Progress                 │
│  Type: Feature                       │
│  Due date: Oct 30, 2025              │
└──────────────────────────────────────┘
```

### Toast Notification (Timer Start)
```
┌────────────────────────────────────────┐
│ ✓  Timer started for                   │
│    [TASK-001] Design Homepage          │
└────────────────────────────────────────┘
```

### Toast Notification (Timer Conflict)
```
┌────────────────────────────────────────┐
│ ⚠  Timer is already running for        │
│    TASK-002 - Create API Endpoints.    │
│    Please stop that timer first.       │
└────────────────────────────────────────┘
```

## Benefits

### For Users:
✅ Quick reference in conversations: "Did you finish TASK-001?"
✅ Easy to search and filter tasks
✅ Professional identification system
✅ Less confusion with similar task names
✅ Better communication across team

### For Developers:
✅ Unique identifier for tracking
✅ Easier debugging and logging
✅ Better API responses
✅ Simpler task references in code

### For Project Management:
✅ Quick task identification in reports
✅ Easy to reference in meetings
✅ Better task tracking
✅ Professional documentation

## UI/UX Details

### Task Code Badge Style:
- **Font**: Monospace (`Courier New`)
- **Color**: Gray (`#64748b`)
- **Background**: Light gray (`#f1f5f9`)
- **Border**: Subtle border (`#e2e8f0`)
- **Size**: Small (0.75rem)
- **Position**: Above task title

### Notification Format:
- **Starting Timer**: `[CODE] Title`
- **Conflict Warning**: `CODE - Title`
- Clear, consistent formatting
- Easy to scan and read

## Testing Checklist

- [ ] Database migration runs successfully
- [ ] New tasks receive unique codes
- [ ] Codes are truly unique (no duplicates)
- [ ] Task code displays in detail panel
- [ ] Notifications show task codes
- [ ] Timer conflict shows correct task name and code
- [ ] Existing tasks handled properly (if applicable)
- [ ] Code generation is atomic (no race conditions)

## Future Enhancements

1. **Custom Code Formats**: Allow tenants to choose code format
2. **Project Prefixes**: Use project abbreviations in codes
3. **Search by Code**: Add search functionality for task codes
4. **Code in URLs**: Use task codes in URLs instead of IDs
5. **Export with Codes**: Include codes in reports and exports
6. **Code History**: Track code changes if renumbering needed

---

**Implementation Date**: 2025-11-03  
**Status**: ✅ Frontend Complete | ⏳ Backend Migration Required
