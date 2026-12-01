# Fix: "Unknown Task" in Timer Notifications

## Issue
When a timer is running and you try to start another timer, the notification shows:
```
⚠️ Timer is already running for "Unknown Task". Please stop that timer first.
```

## Root Cause
The timer service was storing only the task ID and title in localStorage, but wasn't properly handling the task title when it was missing or empty. This happened when:
1. localStorage had old timer data without proper task title
2. Timer was started before task data was fully loaded
3. Task title wasn't saved correctly

## Solution Applied ✅

### 1. Enhanced TimerService
Added better handling for task titles and codes:

```typescript
// Now stores:
- taskId: number
- taskTitle: string (with fallback)
- taskCode: string (optional)
- startTime: Date

// Fallback logic:
const taskTitle = savedTaskTitle || `Task #${savedTaskId}`;
```

### 2. Updated localStorage Keys
```javascript
activeTaskTimer       // Start time
activeTaskTimerId     // Task ID
activeTaskTimerTitle  // Full title (TASK-001 - Task Name)
activeTaskTimerCode   // Just the code (TASK-001)
```

### 3. Improved Notification Format

**Before**:
```
Timer is already running for "Unknown Task"
```

**After**:
```
Timer is already running for "TASK-001 - Create API Endpoints"
or
Timer is already running for "Create API Endpoints"
or (worst case)
Timer is already running for "Task #123"
```

## How It Works Now

### Starting a Timer:
```typescript
startTimer(taskId, taskIdentifier, taskCode)
// Stores: "TASK-001 - Task Name" as identifier
// Stores: "TASK-001" as code
```

### Checking Active Timer:
```typescript
const activeTimer = timerService.getActiveTimer();
const display = activeTimer.taskCode 
  ? `${activeTimer.taskCode} - ${activeTimer.taskTitle}`
  : activeTimer.taskTitle;
```

## Testing the Fix

### Test 1: Start Timer with Code
1. Open a task with taskCode (e.g., TASK-001)
2. Start the timer
3. Open another task
4. Try to start timer
5. **Expected**: "Timer is already running for TASK-001 - [Task Name]"

### Test 2: Start Timer without Code
1. Open a task without taskCode
2. Start the timer
3. Open another task
4. Try to start timer
5. **Expected**: "Timer is already running for [Task Name]"

### Test 3: Refresh Page
1. Start a timer on any task
2. Refresh the page
3. Open a different task
4. Try to start timer
5. **Expected**: Shows correct task name (not "Unknown Task")

## Quick Fix for Existing Issues

If you're still seeing "Unknown Task", clear your localStorage:

### Option 1: Browser DevTools
```javascript
// Open browser console (F12) and run:
localStorage.removeItem('activeTaskTimer');
localStorage.removeItem('activeTaskTimerId');
localStorage.removeItem('activeTaskTimerTitle');
localStorage.removeItem('activeTaskTimerCode');
```

### Option 2: Clear All Timer Data
```typescript
// Add this button temporarily to your UI:
clearAllTimers() {
  localStorage.clear(); // Clears everything
  // Or be specific:
  Object.keys(localStorage).forEach(key => {
    if (key.startsWith('activeTask')) {
      localStorage.removeItem(key);
    }
  });
  window.location.reload();
}
```

## Code Changes Made

### timer.service.ts
```diff
+ taskCode?: string; // Added to ActiveTimer interface
+ private readonly TIMER_TASK_CODE_KEY = 'activeTaskTimerCode';

+ // Better fallback for task title
+ const taskTitle = savedTaskTitle || `Task #${savedTaskId}`;

+ // Pass task code to startTimer
+ startTimer(taskId: number, taskTitle: string, taskCode?: string): boolean

+ // Save task code
+ if (taskCode) {
+   localStorage.setItem(this.TIMER_TASK_CODE_KEY, taskCode);
+ }
```

### task-detail-panel.component.ts
```diff
+ // Better notification display
+ const taskDisplay = activeTimer.taskCode 
+   ? `${activeTimer.taskCode} - ${activeTimer.taskTitle}`
+   : activeTimer.taskTitle;

+ // Pass taskCode when starting timer
+ const success = this.timerService.startTimer(
+   this.taskId, 
+   taskIdentifier, 
+   taskCode  // <- Now passing code
+ );
```

## Prevention

To prevent "Unknown Task" in the future:

1. ✅ **Always pass task title** when starting timer
2. ✅ **Include task code** if available
3. ✅ **Use fallback** when title is missing
4. ✅ **Store complete information** in localStorage
5. ✅ **Clear old timers** after 24 hours

## Verification Checklist

- [ ] Timer shows task name when starting
- [ ] Notification shows task name when conflict occurs
- [ ] Page refresh preserves task name
- [ ] Task code displays in notifications (if available)
- [ ] No "Unknown Task" messages
- [ ] localStorage has all keys (timer, id, title, code)

## Related Files Changed

1. ✅ `timer.service.ts` - Enhanced storage and fallbacks
2. ✅ `task-detail-panel.component.ts` - Better notification formatting
3. ✅ All timer-related localStorage keys updated

---

**Issue**: ❌ "Unknown Task" in notifications  
**Status**: ✅ **FIXED**  
**Solution**: Enhanced task information storage and fallback logic
