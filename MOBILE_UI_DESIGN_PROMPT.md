# Mobile UI Design Prompt for iKey Task Management System

## Project Overview
Design a modern, intuitive mobile application UI for **iKey Task Management System** - a comprehensive multi-tenant project and task management platform with time tracking, reporting, and team collaboration features.

---

## Application Context

### Core Purpose
A mobile-first task management application that enables teams to manage projects, track tasks, log time, collaborate, and generate reports - all optimized for on-the-go productivity.

### Target Users
- **Developers** - Task execution, time tracking, code reviews
- **Team Leads** - Project oversight, task assignment, team management
- **Managers** - Project analytics, performance reports, resource allocation
- **Admins** - System administration, user management, tenant configuration

---

## Key Features to Design

### 1. Authentication & Onboarding
- **Login Screen**
  - Email/username and password fields
  - "Remember me" option
  - "Forgot password" link
  - Multi-tenant login (tenant selection if applicable)
  
- **Registration Flow**
  - Tenant registration (for new organizations)
  - User registration (for new team members)
  - Role selection during registration

### 2. Dashboard/Home Screen
- **Overview Cards:**
  - Active projects count
  - Tasks assigned to me (with status breakdown)
  - Today's time logged
  - Upcoming deadlines
  - Recent activity feed
  
- **Quick Actions:**
  - Create new task (floating action button)
  - Start timer for active task
  - View notifications
  - Access search

- **Navigation:**
  - Bottom navigation bar with: Home, Projects, Tasks, Calendar, Profile
  - Side drawer menu for additional features

### 3. Projects Module
- **Project List View:**
  - Card-based layout showing project cards
  - Each card displays: project name, status badge, progress bar, member avatars, task count
  - Filter options: Active, Completed, Archived
  - Search functionality
  - Pull-to-refresh
  
- **Project Detail View:**
  - Project header with name, status, dates
  - Tabs: Overview, Tasks (Kanban), Calendar, Team, Reports, Notes
  - Project statistics: completion rate, time spent, task distribution
  - Team members list with roles
  - Quick actions: Add task, Add member, Edit project

### 4. Tasks Module
- **Task List View:**
  - Toggle between: List view, Kanban board, Calendar view, Table view
  - Filter options: Status, Priority, Type, Assignee, Project
  - Search bar
  - Task cards showing: title, assignee avatar, status badge, priority indicator, type badge, due date
  
- **Kanban Board View:**
  - Horizontal scrolling columns for each status: Backlog, To Do, In Progress, In Review, Testing, Done
  - Swipeable task cards
  - Drag-and-drop between columns (with haptic feedback)
  - Floating action button to add task
  - Empty state illustrations
  
- **Calendar View:**
  - 5-day week view (Monday-Friday) optimized for mobile
  - Swipe to navigate weeks
  - Tasks displayed as colored blocks on their due dates
  - Tap to view task details
  - Create task/event buttons for each day
  
- **Task Detail View:**
  - Sticky header with task title and status
  - Tabs: Details, Comments, Time Log, History, Review
  - **Details Tab:**
    - Task code, description, type, priority
    - Assignee (with avatar)
    - Due date picker
    - Estimated/Actual hours
    - Progress slider (0-100%)
    - Attachments section
    - Related tasks/blockers
  - **Comments Tab:**
    - Comment thread with avatars
    - Add comment input at bottom
    - System-generated status change comments
  - **Time Log Tab:**
    - Timer widget (Start/Pause/Resume/Stop)
    - Total time display
    - Time history timeline (session-by-session)
    - Manual time entry option
  - **History Tab:**
    - Timeline of all changes
    - Who changed what and when
  - **Review Tab:**
    - Review status and ratings
    - Reviewer assignment
    - Review comments

### 5. Time Tracking
- **Timer Widget:**
  - Large, prominent timer display (HH:MM:SS)
  - Start Work button (when no active timer)
  - Pause/Resume toggle button
  - Stop & Save button
  - Current task name display
  - Total time for task
  - Quick task switcher (if multiple tasks)
  
- **Time History:**
  - Timeline view with visual dots
  - Session cards showing: duration, date/time, task name
  - Summary statistics: total time, average session, session count
  - Filter by date range

### 6. Calendar Module
- **Main Calendar View:**
  - Month view with task indicators
  - Week view (5-day work week)
  - Day view with hourly breakdown
  - Color-coded tasks by type/priority
  - Swipe gestures for navigation
  - Create task/event buttons
  
- **Event Management:**
  - Create events (meetings, calls, etc.)
  - Event types with color coding
  - Event details view

### 7. Reports & Analytics
- **Project Analysis:**
  - Completion rate visualization (circular progress)
  - Task status distribution (pie chart)
  - Priority distribution
  - Time spent vs estimated (bar chart)
  - Team member contribution (list with hours)
  - Progress timeline
  
- **Employee Performance:**
  - Employee cards with statistics
  - Task completion grades (Excellent, Good, Fair, Poor)
  - Time efficiency metrics
  - Task count breakdown
  
- **Time Analysis:**
  - Daily/Weekly/Monthly breakdown
  - Time spent per project
  - Time spent per task
  - Charts and graphs optimized for mobile

### 8. User Management
- **User List:**
  - User cards with avatar, name, email, role
  - Filter by role
  - Search functionality
  - Add user button
  
- **User Detail:**
  - Profile information
  - Role assignment
  - Project assignments
  - Shift assignments
  - Activity statistics

### 9. Shifts Management
- **Shift Templates:**
  - List of shift templates
  - Create/edit shift templates
  - Time ranges and days of week
  
- **User Shifts:**
  - Calendar view of user shifts
  - Assign shifts to users
  - Exception handling

### 10. Workspaces & Settings
- **Workspace Management:**
  - Workspace list
  - Workspace details
  - Type management (Task types, Event types)
  - Color coding for types
  
- **Settings:**
  - Profile settings
  - Notification preferences
  - Theme preferences (if applicable)
  - Logout option

---

## Design Requirements

### Visual Style
- **Color Scheme:**
  - Primary: Purple gradient (#667eea → #764ba2)
  - Status Colors:
    - Backlog: Gray (#6B7280)
    - To Do: Blue (#3B82F6)
    - In Progress: Yellow/Orange (#F59E0B)
    - In Review: Purple (#8B5CF6)
    - Testing: Cyan (#06B6D4)
    - Done: Green (#10B981)
  - Priority Colors:
    - Critical: Red (#EF4444)
    - High: Orange (#F97316)
    - Medium: Yellow (#EAB308)
    - Low: Blue (#3B82F6)
    - None: Gray (#9CA3AF)
  
- **Typography:**
  - Headings: Bold, clear hierarchy
  - Body text: Readable, appropriate sizing for mobile
  - Task titles: Prominent, easy to scan
  
- **Icons:**
  - Consistent icon set (Material Icons, Feather, or custom)
  - Clear, recognizable icons for actions
  - Status and priority indicators

### UI Components
- **Cards:**
  - Rounded corners (12-16px)
  - Subtle shadows for depth
  - Touch-friendly tap targets (minimum 44x44px)
  
- **Buttons:**
  - Primary: Solid, gradient background
  - Secondary: Outlined or text buttons
  - Floating Action Button (FAB) for primary actions
  - Clear visual feedback on tap
  
- **Input Fields:**
  - Clear labels
  - Placeholder text
  - Error states
  - Validation feedback
  
- **Navigation:**
  - Bottom navigation bar (5 main items)
  - Top app bar with title and actions
  - Side drawer for secondary navigation
  - Breadcrumbs where applicable
  
- **Modals/Dialogs:**
  - Bottom sheet style for mobile
  - Full-screen modals for complex forms
  - Clear close/cancel actions

### Mobile-Specific Considerations
- **Touch Interactions:**
  - Swipe gestures for navigation (calendar, kanban)
  - Pull-to-refresh on lists
  - Long-press for context menus
  - Drag-and-drop with haptic feedback
  
- **Responsive Layout:**
  - Optimized for portrait orientation (primary)
  - Support for landscape where appropriate
  - Safe area handling (notches, status bars)
  - Keyboard handling (avoid covering inputs)
  
- **Performance:**
  - Lazy loading for images
  - Skeleton loaders for content
  - Smooth animations (60fps)
  - Optimized for various screen sizes (320px - 428px width)

### Accessibility
- **WCAG Compliance:**
  - Minimum touch target size: 44x44px
  - Color contrast ratios (4.5:1 for text)
  - Screen reader support
  - Keyboard navigation support
  
- **User Experience:**
  - Clear visual hierarchy
  - Intuitive navigation patterns
  - Helpful error messages
  - Loading states and feedback
  - Offline state indicators (if applicable)

---

## Screen Flow & User Journeys

### Primary User Journeys:
1. **Login → Dashboard → View Tasks → Open Task → Log Time → Complete Task**
2. **Dashboard → Projects → Project Detail → Kanban → Create Task → Assign Task**
3. **Dashboard → Calendar → View Week → Create Event → Add to Calendar**
4. **Dashboard → Reports → Project Analysis → View Statistics → Export**
5. **Task List → Filter Tasks → Kanban View → Drag Task → Update Status**

---

## Design Deliverables

Please provide:
1. **Wireframes** - Low-fidelity layouts for all major screens
2. **High-Fidelity Mockups** - Complete visual designs with colors, typography, and spacing
3. **Component Library** - Reusable UI components (buttons, cards, inputs, etc.)
4. **Design System Documentation** - Colors, typography, spacing, icons
5. **Interactive Prototype** - Clickable prototype showing key user flows
6. **Design Specifications** - Spacing, sizing, and interaction details for developers

---

## Technical Constraints
- **Platform:** iOS and Android (consider platform-specific design guidelines)
- **Framework:** Angular (for reference, but design should be framework-agnostic)
- **Backend API:** RESTful API with JWT authentication
- **Offline Capability:** Consider offline states and sync indicators

---

## Additional Notes
- The application should feel modern and professional
- Consider dark mode support (optional but recommended)
- Ensure the design scales well across different device sizes
- Focus on making complex features (like reports) accessible and easy to understand on mobile
- Prioritize the most-used features (task management, time tracking) in navigation and layout

---

## Reference Points
- Modern task management apps: Asana, Trello, Monday.com (mobile versions)
- Time tracking apps: Toggl, Clockify (mobile interfaces)
- Project management: Jira, Linear (mobile experiences)
- Design inspiration: Material Design 3, iOS Human Interface Guidelines

---

**Design Goal:** Create a beautiful, intuitive mobile experience that makes task management, time tracking, and team collaboration effortless and enjoyable on mobile devices.







