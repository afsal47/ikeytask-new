# Calendar Feature Implementation

## Overview
A calendar view has been implemented to display tasks by their due dates in a monthly calendar format, similar to popular task management tools. The calendar is integrated into each project's detail view, allowing you to see tasks specific to that project.

## Features Implemented

### 1. **Calendar Component**
- Location: `frontend-angular/src/app/features/tasks/task-calendar/`
- Monthly calendar view with week-based grid layout
- Tasks displayed on their due dates
- Responsive design that adapts to different screen sizes

### 2. **Navigation**
- **Previous/Next Month**: Navigate between months using arrow buttons
- **Today Button**: Quickly jump to the current date with a red dot indicator
- **Month/Year Display**: Shows the current month and year being viewed

### 3. **Task Display**
- Each task card shows:
  - Task title
  - Time (if available)
  - Priority badge (High, Medium, Low)
  - Task type badge
  - Assignee avatar with initials
  - Status color-coded left border
- Maximum of 3 tasks shown per day
- "+X more" indicator when more than 3 tasks exist on a date

### 4. **Interaction**
- Click on a task to view its details (navigates to task detail page)
- Click on a date to select it (visual feedback with blue outline)
- Hover effects on tasks and dates
- Filter and search buttons in header (ready for future implementation)

### 5. **Styling**
- Color-coded task statuses:
  - Backlog: Gray (#9ca3af)
  - To Do: Blue (#3b82f6)
  - In Progress: Orange (#f59e0b)
  - In Review: Purple (#8b5cf6)
  - Testing: Cyan (#06b6d4)
  - Done: Green (#10b981)
  - Blocked: Red (#ef4444)
- Priority colors:
  - High: Red background
  - Medium: Yellow/Orange background
  - Low: Green background
- Today's date highlighted with blue background and white number in blue circle

## How to Access

### Via Project Tools
1. Log into the application
2. Navigate to **Projects** from the left sidebar
3. Click on a project to open its detail view
4. In the project tools sidebar, click on **"Calendar"**
5. The calendar will load showing the current month with tasks from that specific project

### Direct URL
Navigate to: `/projects/:projectId/calendar`
Example: `/projects/1/calendar`

## Routes Configuration
The calendar is accessible within each project's routing structure. The route is already configured in `projects.routes.ts`:

```typescript
{
  path: ':id/calendar',
  loadComponent: () => import('./project-detail/project-detail.component')
}
```

The ProjectDetailComponent detects the 'calendar' path segment and displays the calendar component.

## Data Source
- Tasks are fetched from the backend API: `GET /tasks?projectId=:id`
- Only tasks with a `dueDate` field will appear on the calendar
- Tasks are automatically filtered by the current project ID
- Tasks are displayed on their corresponding due date in the calendar

## Future Enhancements (Optional)
1. **Filtering**:
   - Filter by project
   - Filter by assignee
   - Filter by status or priority

2. **Search**:
   - Search tasks by title or description

3. **Drag & Drop**:
   - Drag tasks between dates to reschedule

4. **Create Task**:
   - Click on a date to create a new task with that due date

5. **Week/Day Views**:
   - Toggle between month, week, and day views

6. **Task Time Slots**:
   - Show tasks in time slots throughout the day

## Files Created
1. `task-calendar.component.ts` - Component logic
2. `task-calendar.component.html` - Template
3. `task-calendar.component.scss` - Styles

## Files Modified
1. `project-detail.component.ts` - Added TaskCalendarComponent import
2. `project-detail.component.html` - Integrated calendar component in the calendar case
3. `task-calendar.component.ts` - Added @Input() projectId for project-specific filtering

## Technical Details

### Calendar Generation Algorithm
- Calculates first and last day of the month
- Adjusts for Monday-start week (Monday = 0, Sunday = 6)
- Fills in previous month days to complete the first week
- Fills in next month days to complete the last week
- Generates a 5-6 week grid depending on the month

### Task Filtering
Tasks are filtered by comparing the due date (date only, ignoring time) with the calendar date:
```typescript
const taskDate = new Date(task.dueDate);
taskDate.setHours(0, 0, 0, 0);
return taskDate.getTime() === targetDate.getTime();
```

### Performance
- Uses Angular signals for reactive state management
- Computed values for calendar weeks and month/year display
- Lazy loading of component via route configuration

## Browser Compatibility
- Modern browsers (Chrome, Firefox, Safari, Edge)
- Responsive design works on desktop, tablet, and mobile devices

## Testing
To test the calendar:
1. Create a project or navigate to an existing project
2. Create tasks within that project with different due dates
3. Navigate to the project's calendar view via the project tools sidebar
4. Verify only tasks from the current project appear on their due dates
5. Test navigation between months using arrow buttons
6. Test "Today" button functionality to jump to current date
7. Click on tasks to ensure navigation to detail view works
8. Switch to a different project and verify the calendar shows only that project's tasks
