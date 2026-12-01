# Timer Restrictions and Start Date Lock Feature

## Overview
This feature implements two key improvements to the task timer functionality:
1. **Single Timer Enforcement**: Only one timer can run at a time across all tasks
2. **Start Date Protection**: The start date field is locked when a timer is running

## Changes Implemented

### 1. Timer Service (NEW)
**File**: `frontend-angular/src/app/core/services/timer.service.ts`

A new global timer service that manages timer state across the entire application:

#### Key Features:
- Tracks which task has an active timer
- Stores timer information in localStorage for persistence
- Provides methods to check timer status globally
- Prevents multiple timers from running simultaneously

#### Methods:
- `getActiveTimer()`: Returns the currently active timer (if any)
- `isTimerRunning()`: Checks if any timer is running
- `isTimerRunningForTask(taskId)`: Checks if a specific task has the running timer
- `startTimer(taskId, taskTitle)`: Starts a timer (returns false if another is running)
- `stopTimer()`: Stops the active timer
- `getTimerStartTime(taskId)`: Gets the start time for a specific task's timer

### 2. Task Detail Panel Component
**Files**: 
- `frontend-angular/src/app/features/tasks/task-detail-panel/task-detail-panel.component.ts`
- `frontend-angular/src/app/features/tasks/task-detail-panel/task-detail-panel.component.html`
- `frontend-angular/src/app/features/tasks/task-detail-panel/task-detail-panel.component.scss`

#### TypeScript Changes:
- Integrated `TimerService` for global timer management
- Added toast notification system for user feedback
- Updated `startTimer()` to check for existing timers
- Added notification when attempting to start a second timer
- Added methods for start date management:
  - `formatStartDate()`: Formats the start date for display
  - `openStartDatePicker()`: Opens date picker (blocked if timer running)
  - `onStartDateChange()`: Handles date changes (blocked if timer running)
  - `clearStartDate()`: Clears the date (blocked if timer running)
  - `getFormattedStartDateForInput()`: Gets date in input format

#### HTML Changes:
- Added **Start Date** property row in task properties section
- Start date field shows a lock icon when timer is running
- Clear button is hidden when timer is active
- Date input is disabled when timer is running
- Added toast notification component for alerts

#### SCSS Changes:
- Added styles for disabled date field (grayed out, cursor: not-allowed)
- Added lock icon styling (amber color)
- Added toast notification styles with animations
- Toast supports 4 types: success, error, warning, info

### 3. User Experience Flow

#### Starting a Timer:
1. User clicks "Start timer" button
2. System checks if another timer is running (via TimerService)
3. If another timer exists:
   - Shows warning toast: "Timer is already running for [Task Name]. Please stop that timer first."
   - Timer does not start
4. If no other timer is running:
   - Timer starts successfully
   - Shows success toast: "Timer started successfully"
   - Start date field becomes locked

#### Editing Start Date:
1. When timer is NOT running:
   - User can click to edit start date
   - User can clear start date
   - Normal functionality

2. When timer IS running:
   - Start date field is visually disabled (grayed out)
   - Lock icon appears on the right
   - Clicking does nothing (no date picker opens)
   - Hover shows tooltip: "Cannot change start date while timer is running"

#### Stopping a Timer:
1. User clicks the running timer button
2. Time is logged to the database
3. Timer is cleared from TimerService
4. Start date field becomes editable again
5. Shows success toast: "Time logged successfully"

## Technical Details

### LocalStorage Keys:
- `activeTaskTimer`: Stores the timer start time (ISO string)
- `activeTaskTimerId`: Stores the task ID with active timer
- `activeTaskTimerTitle`: Stores the task title for display in warnings

### Timer Persistence:
- Timers persist across page refreshes and browser sessions
- Timer data expires after 24 hours
- Only one timer can be active at any time

### Visual Indicators:
1. **Lock Icon**: Amber colored lock appears when timer is running
2. **Disabled State**: Start date field becomes grayed out with reduced opacity
3. **Cursor Change**: Cursor changes to "not-allowed" over locked field
4. **Toast Notifications**: 
   - Warning (amber): When trying to start a second timer
   - Success (green): When timer starts/stops
   - Error (red): When operations fail

## Benefits

1. **Prevents Timer Conflicts**: Only one task can have an active timer at a time
2. **Data Integrity**: Start date cannot be accidentally changed while timing
3. **Clear Feedback**: Users get immediate visual and notification feedback
4. **Better UX**: Users know which task is being timed
5. **Persistent State**: Timer state survives page refreshes

## Testing Scenarios

1. **Single Timer Enforcement**:
   - Start timer on Task A
   - Try to start timer on Task B
   - Verify warning notification appears
   - Verify Task B timer doesn't start

2. **Start Date Lock**:
   - Start timer on a task
   - Verify start date field is disabled
   - Verify lock icon appears
   - Try clicking on start date field
   - Verify date picker doesn't open

3. **Timer Stop**:
   - Stop a running timer
   - Verify start date field becomes editable
   - Verify lock icon disappears

4. **Timer Persistence**:
   - Start timer on a task
   - Refresh the page
   - Verify timer continues running
   - Verify start date remains locked

5. **Cross-Task Behavior**:
   - Start timer on Task A
   - Open Task B detail panel
   - Verify Task B's start date is editable
   - Try to start timer on Task B
   - Verify warning about Task A timer

## Browser Support
- Modern browsers with localStorage support
- CSS animations supported
- Signals API (Angular 16+)

## Future Enhancements
- Global timer widget showing active timer in header
- Quick stop button in header
- Timer history view
- Multiple timer support with priority system
