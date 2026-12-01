# Task Permissions Implementation Plan

## Current Requirements

### Base Requirement
- **Assigned User**: Can ONLY update the status of the task
- **Other Project Members**: Can view tasks (read-only)
- **Project Managers/Admins**: To be discussed

---

## Implementation Plan

### 1. Backend Changes

#### A. Update Task Service (`tasks.service.ts`)
- Add logic to check if user is the assigned user
- If assigned user → allow only status updates
- If not assigned user → check if user has `tasks.edit` permission
- If user is project member → allow view only

#### B. Update Task Controller (`tasks.controller.ts`)
- Modify `@Patch(':id')` endpoint to handle assigned user permissions
- Create new endpoint `@Put(':id/status')` for status-only updates (already exists!)
- Ensure project membership check for viewing tasks

#### C. Permission Logic
```typescript
// Pseudo-code
if (user.id === task.assignedTo) {
  // Assigned user: Only allow status updates
  if (updateData has fields other than 'status') {
    throw ForbiddenException('Assigned users can only update task status');
  }
} else {
  // Not assigned: Check permissions
  if (!hasPermission('tasks.edit')) {
    throw ForbiddenException('You do not have permission to edit this task');
  }
}
```

---

### 2. Frontend Changes

#### A. Project Detail Component (`project-detail.component.ts`)
- Add method: `isAssignedUser(task: Task): boolean`
- Add method: `isProjectMember(): boolean`
- Hide/show edit button based on user role and assignment

#### B. Task Detail Panel (`task-detail-panel.component.ts`)
- Add method: `canEditTask(): boolean`
- Add method: `canEditStatusOnly(): boolean`
- Disable/enable form fields based on permissions:
  - Assigned user: Only status dropdown enabled
  - Other fields: Disabled for assigned users

#### C. Template Updates
- Conditionally disable form controls
- Show visual indicators (read-only badges)
- Hide edit buttons for non-authorized users

---

## Discussion Points for Improvements

### 1. **Project Managers/Admins Permissions**
**Question**: What should project managers/admins be able to do?

**Options**:
- **Option A**: Full edit permissions (all fields)
- **Option B**: Full edit + ability to reassign tasks
- **Option C**: Full edit + delete tasks
- **Option D**: Custom permissions based on project role

**Recommendation**: Option B (Full edit + reassign)

---

### 2. **Assigned User Additional Permissions**
**Question**: Should assigned users be able to do anything else besides updating status?

**Options**:
- **Option A**: Status only (current requirement) ✅
- **Option B**: Status + add comments
- **Option C**: Status + add comments + log time
- **Option D**: Status + add comments + log time + toggle subtasks

**Recommendation**: Option C (Status + comments + time logs)
- Comments help with communication
- Time logs are essential for tracking work
- Subtasks help break down work

---

### 3. **Project Members View Permissions**
**Question**: What can project members see?

**Options**:
- **Option A**: View all task details (read-only) ✅
- **Option B**: View + add comments
- **Option C**: View + add comments + view time logs

**Recommendation**: Option B (View + comments)
- Comments enable collaboration
- Time logs might be sensitive (salary/billing)

---

### 4. **Task Creator Permissions**
**Question**: Should the task creator have special permissions?

**Options**:
- **Option A**: Same as assigned user (if they're assigned)
- **Option B**: Can edit even if not assigned
- **Option C**: Can delete their own tasks

**Recommendation**: Option B (Creator can edit even if not assigned)
- Allows creators to fix mistakes or update requirements

---

### 5. **Status Update Restrictions**
**Question**: Should there be restrictions on status transitions?

**Options**:
- **Option A**: No restrictions (any status → any status)
- **Option B**: Workflow-based (e.g., "New Task" → "In Progress" → "Done")
- **Option C**: Role-based restrictions (assigned user can't set to "Done" without review)

**Recommendation**: Option B (Workflow-based)
- Prevents invalid state transitions
- Ensures proper task lifecycle

---

### 6. **Visual Indicators**
**Question**: How should we indicate permissions in the UI?

**Options**:
- **Option A**: Disable fields (grayed out)
- **Option B**: Show badges ("Read-only", "Status only")
- **Option C**: Hide fields completely
- **Option D**: Show tooltips explaining why fields are disabled

**Recommendation**: Option D (Disable + tooltips)
- Clear communication
- Better UX

---

## Proposed Permission Matrix

| User Role | View Task | Edit Status | Edit All Fields | Add Comments | Log Time | Delete Task | Reassign |
|-----------|-----------|------------|----------------|--------------|----------|-------------|----------|
| **Assigned User** | ✅ | ✅ | ❌ | ✅ (recommended) | ✅ (recommended) | ❌ | ❌ |
| **Project Member** | ✅ | ❌ | ❌ | ✅ (recommended) | ❌ | ❌ | ❌ |
| **Project Manager** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (recommended) | ✅ |
| **Task Creator** | ✅ | ✅ | ✅ (if not assigned) | ✅ | ✅ | ✅ (own tasks) | ✅ |

---

## Implementation Steps

### Phase 1: Backend (Core Logic)
1. ✅ Update `tasks.service.ts` to check assigned user
2. ✅ Modify update method to restrict fields for assigned users
3. ✅ Add project membership check
4. ✅ Update error messages

### Phase 2: Frontend (UI Updates)
1. ✅ Add permission check methods
2. ✅ Update task detail panel to disable fields
3. ✅ Hide/show edit buttons in task list
4. ✅ Add visual indicators (tooltips, badges)

### Phase 3: Testing
1. ✅ Test assigned user can only update status
2. ✅ Test project members can view but not edit
3. ✅ Test project managers can edit all fields
4. ✅ Test error handling

### Phase 4: Enhancements (Based on Discussion)
1. ⏳ Add comments permission for assigned users
2. ⏳ Add time logging permission for assigned users
3. ⏳ Add workflow restrictions for status updates
4. ⏳ Add visual indicators and tooltips

---

## Questions for Discussion

1. **Project Managers**: Should they have full edit permissions?
2. **Assigned Users**: Should they be able to add comments and log time?
3. **Project Members**: Should they be able to add comments?
4. **Status Workflow**: Should there be restrictions on status transitions?
5. **Task Creator**: Should creators have special permissions?
6. **Visual Design**: How should we indicate read-only/limited permissions?

---

## Next Steps

1. **Review this document** and provide feedback
2. **Answer discussion questions** to finalize requirements
3. **Approve implementation plan**
4. **Begin Phase 1 implementation**

---

## Notes

- Current endpoint `PUT /tasks/:id/status` already exists and requires `tasks.edit` permission
- We may need to create a new permission `tasks.edit.status` for assigned users
- Or modify the existing endpoint to allow assigned users without full `tasks.edit` permission
















