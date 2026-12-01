# Calendar Week View Update

## ✅ Implementation Complete

The calendar has been updated to match the reference image with a **week view timeline layout** instead of a monthly grid.

## What Changed

### 1. **View Type**
- **Before**: Monthly calendar grid (like Google Calendar month view)
- **After**: Weekly timeline view with hourly time slots (like project management tools)

### 2. **Layout Structure**
```
┌─────────────────────────────────────────────┬─────────────┐
│ Calendar Header (Today, Navigation, Filter) │             │
├───────┬─────────────────────────────────────┤ Waiting     │
│ Time  │ Mon | Tue | Wed | Thu | Fri | Sat | Sun          │
├───────┼─────────────────────────────────────┤ List        │
│ 0h    │                                     │             │
│ 1h    │                                     │ (Unscheduled│
│ 2h    │                                     │  Tasks)     │
│ ...   │         [Task Cards]                │             │
│ 23h   │                                     │             │
└───────┴─────────────────────────────────────┴─────────────┘
```

### 3. **Key Features**

#### Week View Timeline
- **7-day view**: Shows current week (Monday to Sunday)
- **Hourly time slots**: 24-hour grid (0h to 23h)
- **Tasks positioned by time**: Tasks appear in their scheduled time slot
- **Date headers**: Each day shows date number and day name
- **Today highlighting**: Current day has blue background highlight

#### Task Cards
- **Avatar**: Shows assignee initials
- **Title**: Task name prominently displayed
- **Tags**: Priority, Type, and Project badges
- **Time tracking**: Shows actual/estimated hours (e.g., "0h / 10h")
- **Icons**: Subtask count and comment count indicators
- **Color-coded borders**: Left border color matches task status

#### Waiting List Sidebar
- **Right-side panel**: Shows unscheduled tasks
- **Count badge**: Displays number of waiting tasks
- **Quick access**: Add and search buttons
- **Compact cards**: Shows assignee avatar and name

#### Navigation
- **Today button**: Jump to current week (blue button with white dot)
- **Week navigation**: Previous/Next week arrows
- **Filter button**: (Ready for future filtering features)

## Visual Design

### Colors & Styling
- **Task cards**: Light blue background (#e0f2fe) with border
- **Status borders**: Color-coded left border (Blue, Orange, Purple, etc.)
- **Priority badges**:
  - High: Red background
  - Medium: Yellow/Orange background
  - Low: Green background
- **Today column**: Subtle beige highlight (#fefcf8)
- **Today header**: Blue background (#eff6ff)

### Layout Details
- **Time column**: 80px width, gray background
- **Day columns**: Equal width, flexible
- **Time slots**: 60px height each
- **Task cards**: Fit within time slot, support multiple tasks per slot
- **Responsive**: Adapts to different screen sizes

## How to Use

### Viewing Tasks
1. Navigate to `/projects/:id/calendar`
2. See tasks scheduled throughout the week
3. Tasks appear in their scheduled time slot based on due date/time
4. Today's column is highlighted

### Navigation
- **Today Button**: Click to jump to current week
- **Arrow Buttons**: Navigate to previous/next week
- **Click Task**: Opens task detail panel

### Task Information
Each task card shows:
- Assignee avatar
- Task title
- Priority level (color badge)
- Task type (blue badge)
- Time spent vs estimated (e.g., "0h / 10h")
- Subtask completion count (if any)
- Comment count (if any)

### Waiting List
- Unscheduled tasks appear in the right sidebar
- Tasks without due dates
- Tasks in "Backlog" status
- Click to view details

## Technical Implementation

### Component Changes
```typescript
// Week-based instead of month-based
getWeekStart(date: Date): Date
generateWeekDays(): CalendarDay[]
previousWeek() / nextWeek()

// Time-based task positioning
getTaskTime(task: Task): number
getTasksForDateTime(date: Date, hour: number): Task[]
getUnscheduledTasks(): Task[]

// Time formatting
formatHours(hours: number): string
```

### Data Structure
```typescript
interface CalendarDay {
  date: Date;
  dayNumber: number;
  isCurrentMonth: boolean; // Always true for week view
  isToday: boolean;
  tasks: Task[];
}
```

### Template Structure
- Week view grid with 7 columns + 1 time column
- 24 time slot rows per day
- Tasks positioned in appropriate time slots
- Waiting list sidebar component

## Browser Compatibility
- Modern browsers (Chrome, Firefox, Safari, Edge)
- Responsive design for desktop, tablet, mobile
- Optimized scrolling for 24-hour timeline

## Testing Checklist

- [x] Week view displays current week correctly
- [x] Time slots (0h-23h) display on left
- [x] Tasks appear in correct time slots
- [x] Today's date is highlighted
- [x] Week navigation (prev/next) works
- [x] Today button jumps to current week
- [x] Task cards show all required information
- [x] Waiting list shows unscheduled tasks
- [x] Clicking tasks opens detail panel
- [x] Responsive design works on different screens
- [x] Color coding matches task status
- [x] Time tracking displays correctly

## Future Enhancements

1. **Drag & Drop**: Drag tasks between time slots to reschedule
2. **Task Duration**: Show task height based on estimated hours
3. **Multiple Views**: Toggle between day/week/month views
4. **Time Zones**: Support different time zones
5. **Recurring Tasks**: Visual indicator for recurring tasks
6. **Conflict Detection**: Highlight overlapping tasks
7. **Zoom Levels**: Adjust time slot height
8. **Custom Hours**: Show only working hours (e.g., 8am-6pm)
9. **Drag from Waiting List**: Drag tasks from waiting list to calendar
10. **Bulk Operations**: Select multiple tasks for batch actions

## Files Modified

1. **task-calendar.component.ts**:
   - Changed from monthly to weekly view
   - Added time slot logic
   - Added waiting list filtering
   - Added week navigation

2. **task-calendar.component.html**:
   - Complete rewrite for timeline layout
   - Added time slots grid
   - Added waiting list sidebar
   - Updated task card template

3. **task-calendar.component.scss**:
   - New grid-based layout styles
   - Task card styling matching reference
   - Waiting list sidebar styles
   - Time slot and column styling

## Comparison: Before vs After

### Before (Monthly Grid)
- Traditional calendar month view
- 5-6 weeks displayed
- Tasks shown as small cards on dates
- Limited task information visible
- Monthly navigation

### After (Weekly Timeline)
- Project management style week view
- Hourly time slots throughout the day
- Tasks shown with full details
- Waiting list for unscheduled tasks
- Weekly navigation with today button

## Support

The new calendar view provides a more detailed, time-oriented view of tasks, similar to professional project management tools like Asana, ClickUp, or Monday.com.

Perfect for:
- Time-based task scheduling
- Resource planning
- Daily/weekly planning
- Team coordination
- Deadline tracking
