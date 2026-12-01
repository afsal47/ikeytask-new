# Calendar - Task & Event Creation Buttons

## ✅ Feature: Dual Action Buttons on Empty Days

When hovering over empty calendar days, **two separate buttons** appear - one for creating a **Task** and another for creating an **Event**.

## Visual Layout

### Before Hover (Empty Day)
```
┌──────────────┐
│   October    │
│     2025     │
│              │
│      📅      │
│      —       │
│              │
└──────────────┘
```

### On Hover (Two Buttons Appear)
```
┌──────────────┐
│   October    │
│     2025     │
│              │
│  ┌────┐┌────┐│
│  │📋+ ││📅+ ││  ← Two buttons side by side
│  │Task││Event│
│  └────┘└────┘│
│              │
└──────────────┘
```

## Button Specifications

### 1. **Task Button** (Left - Blue)
```scss
Size: 80px × 80px
Background: Blue gradient (#3b82f6 → #2563eb)
Icon: Clipboard with "+" symbol
Label: "Task"
Color: White
```

**Icon Design:**
- Clipboard outline (document/checklist symbol)
- Plus sign in the center
- Clean, minimal line style

### 2. **Event Button** (Right - Purple)
```scss
Size: 80px × 80px
Background: Purple gradient (#8b5cf6 → #7c3aed)
Icon: Calendar with "+" symbol
Label: "Event"
Color: White
```

**Icon Design:**
- Calendar outline with header
- Plus sign in the center
- Clean, minimal line style

## Layout Details

### Container (`.action-buttons`)
```scss
Position: Absolute center
Display: Flex (horizontal)
Gap: 16px between buttons
Transform: scale(0.9) → scale(1.0) on hover
Opacity: 0 → 1 (fade in)
```

### Individual Buttons
```scss
Width: 80px
Height: 80px
Border-radius: 16px (rounded corners)
Flex-direction: column (icon on top, label below)
Gap: 8px (between icon and label)
Shadow: 0 4px 12px rgba(0, 0, 0, 0.15)
```

## Animation Flow

### 1. **Default State** (No Hover)
- Empty day shows calendar icon and "—"
- Action buttons are hidden (opacity: 0, scale: 0.9)

### 2. **Hover Transition** (0.3s)
```
Placeholder:
  - Opacity: 1.0 → 0.2
  - Transform: translateY(0) → translateY(-10px)

Buttons:
  - Opacity: 0 → 1
  - Transform: scale(0.9) → scale(1.0)
  - Pointer events: none → auto
```

### 3. **Button Hover** (Individual)
```
Transform: translateY(0) → translateY(-4px) scale(1.05)
Shadow: 0 4px 12px → 0 8px 20px
Background: Gradient darkens slightly
```

### 4. **Button Click**
```
Transform: translateY(-2px) scale(0.98)
Visual feedback before action
```

### 5. **Mouse Leave**
```
All animations reverse smoothly
Buttons fade out, placeholder returns
```

## Color Schemes

### Task Button (Blue Theme)
```scss
Normal: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)
Hover:  linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)
Shadow: rgba(59, 130, 246, 0.3) → rgba(59, 130, 246, 0.4)
```

### Event Button (Purple Theme)
```scss
Normal: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)
Hover:  linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)
Shadow: rgba(139, 92, 246, 0.3) → rgba(139, 92, 246, 0.4)
```

## Interaction Flow

### Creating a Task
1. Hover over empty day
2. Two buttons appear
3. Click **"Task"** button (left, blue)
4. Alert shows: "Create TASK for [Date]"
5. TODO: Open task creation modal with date pre-filled

### Creating an Event
1. Hover over empty day
2. Two buttons appear
3. Click **"Event"** button (right, purple)
4. Alert shows: "Create EVENT for [Date]"
5. TODO: Open event creation modal with date pre-filled

## Code Implementation

### TypeScript Methods
```typescript
openCreateTaskForDate(date: Date): void {
  // Alert: "Create TASK for Friday, November 1, 2025"
  // TODO: Open task creation modal
}

openCreateEventForDate(date: Date): void {
  // Alert: "Create EVENT for Friday, November 1, 2025"
  // TODO: Open event creation modal
}
```

### HTML Structure
```html
<div class="empty-day">
  <div class="empty-day-content">
    <!-- Calendar icon and dash -->
  </div>
  
  <div class="action-buttons">
    <button class="btn-create-task">
      <svg><!-- Clipboard + Plus icon --></svg>
      <span>Task</span>
    </button>
    
    <button class="btn-create-event">
      <svg><!-- Calendar + Plus icon --></svg>
      <span>Event</span>
    </button>
  </div>
</div>
```

## Responsive Behavior

### Desktop (>1024px)
- Buttons: 80px × 80px
- Gap: 16px
- Full animations

### Tablet (768-1024px)
- Buttons: 70px × 70px
- Gap: 12px
- Font: 11px

### Mobile (<768px)
- Buttons: 60px × 60px
- Gap: 10px
- Font: 10px
- Simplified shadows

## Accessibility

✅ **Keyboard Accessible**
- Both buttons are focusable via Tab key
- Enter/Space key triggers click

✅ **ARIA Labels**
- Title attributes: "Create Task" / "Create Event"

✅ **Visual Feedback**
- Clear hover states
- Distinct colors (blue vs purple)
- Icon + text labels for clarity

✅ **Screen Reader Friendly**
- Descriptive button labels
- Semantic button elements

## Use Cases

### Task vs Event Distinction

**Use "Task"** for:
- ✅ Work items that need to be completed
- ✅ Action items with checkboxes
- ✅ Items with subtasks
- ✅ Todo items with status tracking
- ✅ Assignments with assignees

**Use "Event"** for:
- 📅 Meetings and appointments
- 📅 Deadlines and milestones
- 📅 Calendar events
- 📅 Time-specific occurrences
- 📅 Reminders and notifications

## Integration Points

### Task Creation Integration
```typescript
openCreateTaskForDate(date: Date): void {
  const formattedDate = date.toISOString().split('T')[0];
  
  // Option 1: Open project's task creation modal
  this.taskService.openCreateModal({
    projectId: this.projectId(),
    dueDate: formattedDate
  });
  
  // Option 2: Navigate with query params
  this.router.navigate(['/projects', this.projectId()], {
    queryParams: { createTask: true, dueDate: formattedDate }
  });
}
```

### Event Creation Integration
```typescript
openCreateEventForDate(date: Date): void {
  const formattedDate = date.toISOString().split('T')[0];
  
  // Open event creation modal/service
  this.eventService.openCreateModal({
    projectId: this.projectId(),
    eventDate: formattedDate
  });
}
```

## Visual Comparison

### Side-by-Side Buttons
```
┌────────────────────────────┐
│                            │
│    ┌─────────┐┌─────────┐ │
│    │   📋    ││   📅    │ │
│    │    +    ││    +    │ │
│    │  Task   ││  Event  │ │
│    └─────────┘└─────────┘ │
│     (Blue)     (Purple)    │
│                            │
└────────────────────────────┘
```

### Button States
```
State 1: Hidden (opacity: 0)
State 2: Visible (opacity: 1, centered)
State 3: Hover (lifted, larger shadow)
State 4: Active (pressed, scale down)
```

## Testing Checklist

- [x] Two buttons appear on empty day hover
- [x] Task button is blue with clipboard icon
- [x] Event button is purple with calendar icon
- [x] Buttons scale and fade in smoothly
- [x] Individual hover effects work
- [x] Click shows correct alert (TASK vs EVENT)
- [x] Buttons positioned side by side with gap
- [x] Labels are readable ("Task" / "Event")
- [x] Animations are smooth (0.3s cubic-bezier)
- [x] Works on all empty day columns
- [x] Background changes on hover
- [x] Placeholder fades to 20% opacity

## CSS Classes

```scss
.empty-day                  // Container
  &:hover                   // Trigger animations

.empty-day-content          // Calendar icon + dash
                           // Fades and moves up on hover

.action-buttons             // Button container (flex)
                           // Centered, scales in

.btn-create-task            // Blue task button
  &:hover                   // Lift and scale effect

.btn-create-event           // Purple event button
  &:hover                   // Lift and scale effect

.btn-label                  // "Task" / "Event" text
```

## Future Enhancements

1. **Quick Forms**: Inline input field appears after clicking
2. **Templates**: Show task/event templates to choose from
3. **Drag to Create**: Drag button to specific time slot
4. **Keyboard Shortcuts**: 'T' for Task, 'E' for Event
5. **Color Coding**: Match project or category colors
6. **Animation Variants**: Different entrance animations
7. **Context Menu**: Right-click for more options
8. **Batch Create**: Create multiple items at once

## Summary

✨ **Two distinct buttons** for creating Tasks (blue) and Events (purple)
✨ **Side-by-side layout** with clear visual separation
✨ **Smooth animations** with scale and fade effects
✨ **Individual hover states** for better interactivity
✨ **Clear labeling** with icons and text
✨ **Ready for integration** with your creation modals

Perfect for quickly adding scheduled items to your calendar! 🎯
