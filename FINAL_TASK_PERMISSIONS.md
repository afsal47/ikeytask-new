# Final Task Permissions Requirements

## Confirmed Requirements

### 1. Assigned User (User assigned to the task)
**Can do:**
- ✅ View task details
- ✅ Update task status ONLY
- ✅ Add comments (on their assigned task)
- ✅ Use timer to log work time (on their assigned task)

**Cannot do:**
- ❌ Edit other fields (title, description, type, priority, assignee, dates, etc.)
- ❌ Delete task
- ❌ Reassign task

### 2. Project Members (Other users in the project)
**Can do:**
- ✅ View task details (read-only)
- ✅ Add comments (on any task in the project)

**Cannot do:**
- ❌ Edit any fields
- ❌ Update status
- ❌ Delete task
- ❌ Use timer

### 3. Project Managers/Admins (For their projects)
**Can do:**
- ✅ View task details
- ✅ Edit ALL fields
- ✅ Update status
- ✅ Add comments
- ✅ Use timer
- ✅ Delete tasks
- ✅ Reassign tasks
- ✅ All admin permissions for their projects

### 4. Task Creator
**To be determined** - Same as assigned user if they're assigned, or same as project member if not?

---

## Implementation Plan

### Backend Changes

1. **Update `tasks.service.ts`**:
   - Check if user is assigned user → allow only status updates
   - Check if user is project member → allow view + comments
   - Check if user is project manager/admin → allow full edit
   - Validate that assigned users can only update status field

2. **Update `tasks.controller.ts`**:
   - Modify `@Patch(':id')` to handle assigned user restrictions
   - Ensure comments endpoint allows assigned users and project members
   - Ensure timer endpoint allows assigned users

### Frontend Changes

1. **Task Detail Panel**:
   - Disable all fields except status for assigned users
   - Show status dropdown as enabled for assigned users
   - Disable all fields for project members (view-only)
   - Enable all fields for project managers/admins
   - Show visual indicators (grayed out fields)

2. **Task List (Projects page)**:
   - Hide edit button for project members
   - Show edit button for assigned users (but only status will be editable)
   - Show full edit for project managers/admins

3. **Comments & Timer**:
   - Enable for assigned users (on their tasks)
   - Enable for project members (on any task)
   - Enable for project managers/admins

---

## Permission Matrix

| User Role | View | Edit Status | Edit All | Comments | Timer | Delete | Reassign |
|-----------|------|-------------|----------|----------|-------|--------|----------|
| **Assigned User** | ✅ | ✅ | ❌ | ✅ (own task) | ✅ (own task) | ❌ | ❌ |
| **Project Member** | ✅ | ❌ | ❌ | ✅ (any task) | ❌ | ❌ | ❌ |
| **Project Manager** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## Questions Remaining

1. **Task Creator**: What permissions should the task creator have if they're not assigned?
   - Option A: Same as project member (view + comments)
   - Option B: Can edit even if not assigned (like project manager)
   - **Recommendation**: Option A (same as project member)

2. **Timer for Assigned Users**: Confirmed - they can use timer on their assigned tasks ✅

---

## Next Steps

1. Implement backend permission checks
2. Update frontend to disable/enable fields based on permissions
3. Add visual indicators (grayed out fields)
4. Test all scenarios
















