# Per-User Timer System

## Overview
The timer system is now **per-user** - each user can have ONE active timer at a time, but multiple users can have their own timers running simultaneously on different tasks.

## How It Works

### Single Timer Per User
- ✅ Each user can run **only one timer** at a time
- ✅ User A can time Task #1 while User B times Task #2
- ✅ User A **cannot** start Timer on Task #2 while Task #1 timer is active
- ✅ Each user's timer data is stored separately in localStorage

### User Isolation
```
User A (John):
  └─ Active Timer: TASK-001 - Design Homepage ✅

User B (Jane):  
  └─ Active Timer: TASK-002 - Create API ✅

User C (Mike):
  └─ No Active Timer (can start any timer)
```

## Technical Implementation

### localStorage Keys (Per User)
Each user has their own set of timer keys:

```javascript
// User ID: 123
activeTaskTimer_user_123_startTime    // Timer start time
activeTaskTimer_user_123_taskId       // Task ID
activeTaskTimer_user_123_taskTitle    // Task title with code
activeTaskTimer_user_123_taskCode     // Task code (TASK-001)

// User ID: 456
activeTaskTimer_user_456_startTime    // Different user's timer
activeTaskTimer_user_456_taskId
// ... etc
```

### Key Components

#### 1. ActiveTimer Interface
```typescript
export interface ActiveTimer {
  userId: number;      // User who owns this timer
  taskId: number;      // Task being timed
  taskTitle: string;   // Task name (with code)
  taskCode?: string;   // Task code (TASK-001)
  startTime: Date;     // When timer started
}
```

#### 2. Storage Key Generation
```typescript
private getStorageKey(suffix: string): string {
  const userId = this.authService.currentUser()?.id || 0;
  return `activeTaskTimer_user_${userId}_${suffix}`;
}

// Examples:
// activeTaskTimer_user_123_startTime
// activeTaskTimer_user_123_taskId
```

#### 3. User-Specific Checks
```typescript
// Only checks if THIS user has a timer running
isTimerRunningForTask(taskId: number): boolean {
  const activeTimer = this.activeTimerSignal();
  const currentUserId = this.authService.currentUser()?.id;
  
  return activeTimer !== null && 
         activeTimer.taskId === taskId && 
         activeTimer.userId === currentUserId;
}
```

## User Flow Examples

### Scenario 1: User Starts First Timer
```
1. User John opens TASK-001
2. Clicks "Start timer"
3. ✅ Timer starts successfully
4. localStorage saves:
   - activeTaskTimer_user_123_startTime: "2025-11-03T10:00:00Z"
   - activeTaskTimer_user_123_taskId: "1"
   - activeTaskTimer_user_123_taskTitle: "TASK-001 - Design Homepage"
   - activeTaskTimer_user_123_taskCode: "TASK-001"
```

### Scenario 2: Same User Tries Second Timer
```
1. User John (timer already running on TASK-001)
2. Opens TASK-002
3. Clicks "Start timer"
4. ⚠️ Warning: "You already have a timer running for TASK-001 - Design Homepage"
5. ❌ Second timer does NOT start
6. Must stop TASK-001 timer first
```

### Scenario 3: Different User Starts Timer
```
1. User Jane opens TASK-002
2. Clicks "Start timer"
3. ✅ Timer starts successfully (even though John has TASK-001 timer)
4. localStorage saves:
   - activeTaskTimer_user_456_startTime: "2025-11-03T10:05:00Z"
   - activeTaskTimer_user_456_taskId: "2"
   - activeTaskTimer_user_456_taskTitle: "TASK-002 - Create API"
   - activeTaskTimer_user_456_taskCode: "TASK-002"
```

### Scenario 4: Multiple Users, Multiple Timers
```
John (User 123):
  ✅ Timer on TASK-001 running
  ❌ Cannot start timer on any other task
  ✅ Can stop TASK-001 timer

Jane (User 456):
  ✅ Timer on TASK-002 running
  ❌ Cannot start timer on any other task
  ✅ Can stop TASK-002 timer

Mike (User 789):
  ✅ No timer running
  ✅ Can start timer on any available task
```

## Benefits

### For Users:
✅ **Personal Timer**: Each user controls their own timer
✅ **No Interference**: Other users' timers don't block yours
✅ **Accurate Tracking**: Time logged to correct user
✅ **Clear Feedback**: "You already have a timer..." (personal)

### For Teams:
✅ **Parallel Work**: Multiple users can time their work simultaneously
✅ **No Blocking**: User A's timer doesn't prevent User B from timing
✅ **Better Collaboration**: Each person tracks their own time
✅ **Accurate Reports**: Time attributed to correct person

### For Project Management:
✅ **Per-User Analytics**: See who spent how much time
✅ **No Conflicts**: Users don't interfere with each other
✅ **Better Metrics**: Accurate time tracking per team member
✅ **Fair Billing**: Time correctly attributed to each user

## Notification Messages

### When User Has Active Timer:
```
⚠️ You already have a timer running for "TASK-001 - Design Homepage". 
   Please stop that timer first.
```

### When Timer Started:
```
✓ Timer started for [TASK-001] Design Homepage
```

### When Timer Stopped:
```
✓ Time logged successfully
```

## Database Integration

When timer is stopped and time is logged:

```typescript
const timeLog = {
  taskId: this.taskId,
  userId: currentUser.id,        // Logged to current user
  hoursSpent: calculatedHours,
  logDate: new Date(),
  description: "Timer session: 01:23:45"
};
```

Time logs are correctly attributed to the user who ran the timer.

## Edge Cases Handled

### 1. User Logout/Login
```
- User A logs out (timer data remains in localStorage)
- User B logs in
- User B has their own separate timer storage
- When User A logs back in, their timer is restored
```

### 2. Page Refresh
```
- User has timer running
- Refreshes page
- Timer automatically restores from localStorage
- Continues counting from where it left off
```

### 3. Multiple Tabs
```
- User opens same task in multiple tabs
- Timer state synchronized via localStorage
- All tabs show same timer status
- Stopping timer in one tab stops it in all tabs
```

### 4. Expired Timers
```
- Timer older than 24 hours is automatically cleared
- Prevents orphaned timer data
- User can start fresh timer
```

## Testing Scenarios

### Test 1: Single User, Single Timer
- [ ] User starts timer on Task A
- [ ] Timer displays correctly
- [ ] User tries to start timer on Task B
- [ ] Warning appears with Task A name
- [ ] Timer B does NOT start

### Test 2: Multiple Users, Multiple Timers
- [ ] User A starts timer on Task 1
- [ ] User B starts timer on Task 2 (different browser/device)
- [ ] Both timers run independently
- [ ] No conflicts or warnings

### Test 3: Timer Persistence
- [ ] User starts timer
- [ ] Refreshes page
- [ ] Timer continues running
- [ ] Correct task name displayed

### Test 4: User Switching
- [ ] User A logs in, starts timer on Task 1
- [ ] User A logs out
- [ ] User B logs in, starts timer on Task 2
- [ ] User A logs back in
- [ ] User A's timer on Task 1 is restored

### Test 5: localStorage Isolation
- [ ] Check localStorage keys include user ID
- [ ] Verify different users have different keys
- [ ] Confirm no cross-user data access

## Migration from Global to Per-User

If you had the old global timer system:

```typescript
// Old global keys (to clean up):
localStorage.removeItem('activeTaskTimer');
localStorage.removeItem('activeTaskTimerId');
localStorage.removeItem('activeTaskTimerTitle');
localStorage.removeItem('activeTaskTimerCode');

// New per-user keys are automatically created
// Format: activeTaskTimer_user_{userId}_{suffix}
```

## localStorage Cleanup

To clean up old timer data:

```typescript
// Clean up for specific user
function cleanupUserTimer(userId: number) {
  localStorage.removeItem(`activeTaskTimer_user_${userId}_startTime`);
  localStorage.removeItem(`activeTaskTimer_user_${userId}_taskId`);
  localStorage.removeItem(`activeTaskTimer_user_${userId}_taskTitle`);
  localStorage.removeItem(`activeTaskTimer_user_${userId}_taskCode`);
}

// Clean up all timer data (all users)
function cleanupAllTimers() {
  Object.keys(localStorage).forEach(key => {
    if (key.startsWith('activeTaskTimer_user_')) {
      localStorage.removeItem(key);
    }
  });
}
```

## Security Considerations

### ✅ User Isolation:
- Each user's timer data stored separately
- No cross-user data access
- User ID embedded in storage keys

### ✅ Authentication Required:
- Timer service checks `authService.currentUser()`
- Returns null if no authenticated user
- Cannot start timer without authentication

### ✅ Data Validation:
- Timer validates user ID matches current user
- Prevents timer manipulation
- 24-hour expiration prevents stale data

## Performance Impact

- **Minimal**: Only reads localStorage on component init
- **Efficient**: Uses signals for reactive updates
- **Lightweight**: ~150 lines of code
- **Fast**: No network calls for timer state

## Future Enhancements

1. **Admin View**: See all active timers across all users
2. **Team Dashboard**: Visual representation of who's timing what
3. **Timer Alerts**: Notify after X hours of timing
4. **Auto-Stop**: Stop timer if user inactive for Y minutes
5. **Timer History**: Show user's timer history
6. **Export Timers**: Download time tracking report

---

**Implementation Date**: 2025-11-03  
**Status**: ✅ Complete  
**Type**: Per-User Timer System  
**Isolation**: User-specific localStorage keys
