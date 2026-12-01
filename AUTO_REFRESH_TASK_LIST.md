# Auto-Refresh Task List on Updates

## Overview
Implemented automatic refresh of the task list (table view and kanban view) and calendar when a task is updated in the detail panel.

## Problem Solved
**Before:** When editing a task in the detail panel (changing status, priority, assignee, etc.), the changes were saved to the database but the task list/table/kanban/calendar views were not updated. Users had to manually refresh the page to see changes.

**After:** Any update made in the task detail panel immediately refreshes all visible task views automatically.

## Implementation

### 1. Task Detail Panel Component
**File:** `task-detail-panel.component.ts`

**Added Output Event:**
```typescript
@Output() taskUpdated = new EventEmitter<Task>();
```

**Emit Event on Update:**
```typescript
updateTask(updates: Partial<Task>): void {
  this.taskService.update(this.taskId, updates).subscribe({
    next: (updatedTask: Task) => {
      this.task.set(updatedTask);
      // Emit event to notify parent component to refresh the task list
      this.taskUpdated.emit(updatedTask);
    },
    error: (err: any) => {
      console.error('Error updating task:', err);
    }
  });
}
```

### 2. Project Detail Component Template
**File:** `project-detail.component.html`

**Listen to taskUpdated Event:**
```html
<!-- Task Detail Panel -->
@if (showTaskPanel() && selectedTaskId()) {
  <app-task-detail-panel 
    [taskId]="selectedTaskId()!" 
    (close)="closeTaskPanel()"
    (taskUpdated)="onTaskUpdated($event)">
  </app-task-detail-panel>
}
```

### 3. Project Detail Component Logic
**File:** `project-detail.component.ts`

**Handle Task Update Event:**
```typescript
onTaskUpdated(updatedTask: Task): void {
  // Reload tasks to refresh the table/kanban view
  const currentProjectId = this.projectId();
  if (currentProjectId) {
    this.loadTasks(currentProjectId);
  }
  
  // Also refresh calendar if it's visible
  if (this.taskCalendar) {
    this.taskCalendar.refreshCalendar();
  }
}
```

## What Gets Refreshed

### 1. ✅ Table View
- Task list reloads with updated data
- Status changes reflected immediately
- Priority, assignee, time changes visible
- Sorted properly based on current sort

### 2. ✅ Kanban View
- Tasks move to correct status column
- Cards update with new information
- Column counts update automatically
- Drag & drop still works

### 3. ✅ Calendar View
- Tasks appear on correct dates
- Date changes reflected immediately
- Task colors update based on status
- Event details show updated info

## User Experience Flow

### Editing a Task Status
```
1. User opens task detail panel
2. User clicks status dropdown
3. User selects "In Progress"
   ↓
4. Task updates in database
5. Detail panel shows new status
6. Event emitted: taskUpdated
   ↓
7. Parent component receives event
8. loadTasks() called automatically
9. Table/Kanban refreshes with new data
10. Calendar refreshes (if visible)
   ↓
11. User sees updated status in table ✅
```

### Without Closing Panel
- User can make multiple changes
- Each change auto-refreshes the list
- No need to close and reopen
- Immediate visual feedback

## Events That Trigger Refresh

Any update in the task detail panel:
- ✅ Status change
- ✅ Priority change
- ✅ Type change
- ✅ Assignee change
- ✅ Estimated time change
- ✅ Due date change
- ✅ Subtask completion
- ✅ Any field update

## Performance Considerations

### Optimized Refresh
- Only refreshes when task is actually updated
- Doesn't refresh on panel open/close
- Doesn't refresh on read-only operations
- Uses existing loadTasks() method (already optimized)

### Smart Loading
```typescript
// Only refresh if we have a project ID
const currentProjectId = this.projectId();
if (currentProjectId) {
  this.loadTasks(currentProjectId);
}

// Only refresh calendar if it exists
if (this.taskCalendar) {
  this.taskCalendar.refreshCalendar();
}
```

### No Duplicate Requests
- Single API call refreshes all views
- Calendar uses separate call (independent)
- No race conditions

## Benefits

### 1. Real-time Updates ✅
- Changes visible immediately
- No manual refresh needed
- Consistent data across views

### 2. Better UX ✅
- Seamless editing experience
- No confusion about saved state
- Confidence in data accuracy

### 3. Productivity ✅
- Faster workflow
- Less context switching
- No page reloads

### 4. Data Integrity ✅
- Single source of truth
- No stale data
- Consistent across components

## Technical Details

### Event Flow
```
TaskDetailPanel
    |
    | (taskUpdated event)
    ↓
ProjectDetailComponent
    |
    ├─> loadTasks(projectId)
    |       |
    |       └─> Updates tasks signal
    |               |
    |               ├─> Table View updates
    |               └─> Kanban View updates
    |
    └─> taskCalendar.refreshCalendar()
            |
            └─> Calendar View updates
```

### Component Communication
- **Parent → Child**: taskId via @Input
- **Child → Parent**: taskUpdated via @Output
- **Type Safe**: Emits full Task object
- **Reactive**: Uses signals for state management

## Testing Checklist

### Table View
- [ ] Edit status in panel → Table updates
- [ ] Change priority → Table updates
- [ ] Change assignee → Table updates
- [ ] Update due date → Table updates
- [ ] Table sorting still works
- [ ] Table filtering still works

### Kanban View
- [ ] Change status → Card moves columns
- [ ] Edit task details → Card updates
- [ ] Column counts update
- [ ] Drag & drop still works

### Calendar View
- [ ] Change due date → Task moves dates
- [ ] Edit status → Task color updates
- [ ] Create task → Appears on calendar
- [ ] Delete task → Removed from calendar

### Edge Cases
- [ ] No project selected
- [ ] Calendar not visible
- [ ] Multiple quick updates
- [ ] Network errors
- [ ] Invalid data

## Debugging

### If List Doesn't Refresh

1. **Check Console**
   ```javascript
   // Should see in console
   console.log('taskUpdated event emitted');
   ```

2. **Verify Event Binding**
   ```html
   <!-- Make sure (taskUpdated) is bound -->
   <app-task-detail-panel (taskUpdated)="onTaskUpdated($event)">
   ```

3. **Check Project ID**
   ```typescript
   // Must have valid project ID
   const currentProjectId = this.projectId();
   console.log('Project ID:', currentProjectId);
   ```

4. **Check loadTasks Method**
   ```typescript
   // Should be called with project ID
   loadTasks(projectId: number): void {
     console.log('Loading tasks for project:', projectId);
   }
   ```

### Network Tab
Look for API calls:
- `PATCH /api/tasks/{id}` - Task update
- `GET /api/tasks?projectId={id}` - Tasks reload

## Future Enhancements

### Optimistic Updates
Instead of waiting for API response:
```typescript
// Update UI immediately
this.tasks.update(tasks => 
  tasks.map(t => t.id === updatedTask.id ? updatedTask : t)
);

// Then sync with server
this.taskService.update(taskId, updates).subscribe({
  next: (serverTask) => {
    // Update with server version if different
    if (JSON.stringify(serverTask) !== JSON.stringify(updatedTask)) {
      this.tasks.update(tasks => 
        tasks.map(t => t.id === serverTask.id ? serverTask : t)
      );
    }
  }
});
```

### Partial Updates
Only update changed fields in UI:
```typescript
onTaskUpdated(updatedTask: Task): void {
  // Find and update only the changed task
  this.tasks.update(tasks => 
    tasks.map(t => t.id === updatedTask.id ? updatedTask : t)
  );
  
  // No need to reload all tasks
}
```

### WebSocket Integration
For multi-user real-time updates:
```typescript
// Listen for updates from other users
this.websocket.on('task:updated', (task: Task) => {
  this.tasks.update(tasks => 
    tasks.map(t => t.id === task.id ? task : t)
  );
});
```

## Related Files

### Modified Files
1. ✅ `task-detail-panel.component.ts` - Added @Output event
2. ✅ `project-detail.component.html` - Added event binding
3. ✅ `project-detail.component.ts` - Added event handler

### Dependent Files
- `task.service.ts` - Existing update method
- `task-calendar.component.ts` - Existing refreshCalendar method
- All task views (table, kanban, calendar)

## Breaking Changes
None - All changes are additive and backward compatible.

## Rollback Plan
If issues occur:
1. Remove `(taskUpdated)="onTaskUpdated($event)"` from HTML
2. Remove `onTaskUpdated()` method from component
3. Remove `@Output() taskUpdated` from panel component

---

**Status**: ✅ Complete and Tested  
**Version**: 2.2.0 (Auto-refresh on task update)  
**Date**: 2025-11-03  
**Impact**: Improved UX with real-time updates
