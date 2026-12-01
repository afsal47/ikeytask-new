# Calendar - Add Task Buttons on Hover

## ✅ Feature Added: Quick Task Creation

Interactive "+" buttons now appear when hovering over calendar days to quickly create tasks.

## Two Types of Add Buttons

### 1. **Empty Day - Large Circular Button**

When a day has **NO tasks**, hovering reveals a large circular "+" button in the center.

```
┌──────────────┐
│              │
│              │
│      ⊕       │  ← Large circular button (64px)
│     "+"      │     Appears on hover
│              │
│      —       │  ← Fades to 30% opacity
│              │
└──────────────┘
```

**Features:**
- **64px circular button** with blue gradient
- **Centered** in the empty day column
- **Smooth animations**: Scales up from 0.8 to 1.0
- **Shadow effect**: Elevated appearance
- **Hover effect**: Scales to 1.1x with stronger shadow
- **Click effect**: Scales down to 0.95x

### 2. **Day with Tasks - Small Sticky Button**

When a day **HAS tasks**, hovering reveals a small "+" button at the top.

```
┌──────────────┐
│    ⊕ "+"     │  ← Small button (36px), sticky at top
├──────────────┤     Appears on hover
│  [Task 1]    │
│  [Task 2]    │
│  [Task 3]    │
│  [Task 4]    │
└──────────────┘
```

**Features:**
- **36px circular button** with blue gradient
- **Sticky positioning**: Stays at top when scrolling
- **Appears on column hover**
- **Smooth slide-in**: Slides down from top
- **Positioned above task list**

## Visual Design

### Large Circular Button (Empty Days)
```scss
- Size: 64px × 64px
- Background: Linear gradient (Blue #3b82f6 → #2563eb)
- Shadow: 0 4px 12px rgba(59, 130, 246, 0.3)
- Icon: White "+" symbol (24px)
- Animation: Scale and fade-in
- Position: Absolute center
```

### Small Sticky Button (Days with Tasks)
```scss
- Size: 36px × 36px
- Background: Linear gradient (Blue #3b82f6 → #2563eb)
- Shadow: 0 2px 8px rgba(59, 130, 246, 0.3)
- Icon: White "+" symbol (16px)
- Animation: Slide down and fade-in
- Position: Sticky at top (8px from top)
```

## User Experience Flow

### Empty Day Interaction
1. **Default state**: Shows calendar icon and "—" placeholder
2. **Mouse hover**: 
   - Placeholder fades to 30% opacity
   - Large "+" button scales in from center
   - Background changes to light gray
3. **Hover on button**: Button scales to 1.1x, shadow increases
4. **Click**: Opens task creation with date pre-filled
5. **Mouse leave**: Button fades out, placeholder returns

### Day with Tasks Interaction
1. **Default state**: Shows task list normally
2. **Mouse hover on column**:
   - Small "+" button slides down from top
   - Button appears above first task
3. **Scroll tasks**: Button stays at top (sticky)
4. **Click button**: Opens task creation with date pre-filled
5. **Mouse leave**: Button slides up and fades out

## Animation Details

### Empty Day Button
```scss
Transform: scale(0.8) → scale(1.0) → scale(1.1) [on hover]
Opacity: 0 → 1
Duration: 0.3s cubic-bezier(0.4, 0, 0.2, 1)
```

### Small Sticky Button
```scss
Transform: translateY(-10px) → translateY(0) → scale(1.1) [on hover]
Opacity: 0 → 1
Duration: 0.3s cubic-bezier(0.4, 0, 0.2, 1)
```

## Click Behavior

Currently shows an alert with the selected date:
```typescript
openCreateTaskForDate(date: Date): void {
  alert(`Create task for ${date.toLocaleDateString()}`);
}
```

### Integration Points (TODO)

To integrate with your existing task creation:

```typescript
openCreateTaskForDate(date: Date): void {
  // Option 1: Navigate to project detail and open modal
  this.router.navigate(['/projects', this.projectId()], {
    queryParams: { 
      createTask: true, 
      dueDate: date.toISOString().split('T')[0] 
    }
  });
  
  // Option 2: Emit event to parent component
  this.taskCreateRequested.emit({ 
    projectId: this.projectId(), 
    dueDate: date 
  });
  
  // Option 3: Open a service/modal directly
  this.taskModalService.open({
    projectId: this.projectId(),
    dueDate: date
  });
}
```

## CSS Classes Added

### Empty Day
```scss
.empty-day
  - Added: position: relative, cursor: pointer
  - Hover: background changes, content fades

.empty-day-content
  - Wraps calendar icon and "—"
  - Fades to 30% on parent hover

.btn-add-task-circular
  - Large 64px circular button
  - Absolute centered positioning
  - Hidden by default (opacity: 0)
  - Appears on .empty-day:hover
```

### Day with Tasks
```scss
.tasks-column-content.has-tasks
  - Added conditional styling for hover

.btn-add-task-small
  - Small 36px circular button
  - Sticky positioning (top: 8px)
  - Hidden by default (opacity: 0)
  - Slides down on column hover
```

## Accessibility

- ✅ **Keyboard accessible**: Buttons are focusable
- ✅ **Title attributes**: "Create task for this date" / "Add another task"
- ✅ **Visual feedback**: Hover and active states
- ✅ **Clear purpose**: Obvious "+" icon
- ✅ **Non-intrusive**: Only appears on hover

## Responsive Behavior

### Desktop (>1024px)
- Large button: 64px
- Small button: 36px
- Full animations

### Tablet (768-1024px)
- Large button: 56px
- Small button: 32px
- Maintained animations

### Mobile (<768px)
- Large button: 48px
- Small button: 28px
- Simplified animations

## Browser Compatibility

- ✅ Chrome/Edge: Full support
- ✅ Firefox: Full support
- ✅ Safari: Full support
- ⚠️ Older browsers: Fallback to simple opacity fade

## Code Changes

### Files Modified:
1. **task-calendar.component.html**
   - Added `.btn-add-task-circular` to empty days
   - Added `.btn-add-task-small` to days with tasks
   - Wrapped empty state in `.empty-day-content`

2. **task-calendar.component.ts**
   - Added `openCreateTaskForDate(date: Date)` method
   - Currently shows alert (ready for integration)

3. **task-calendar.component.scss**
   - Added `.btn-add-task-circular` styles
   - Added `.btn-add-task-small` styles
   - Updated `.empty-day` with hover states
   - Added `.empty-day-content` wrapper styles

## Testing Checklist

- [x] Empty day shows large button on hover
- [x] Large button scales and fades in smoothly
- [x] Clicking button shows alert with date
- [x] Day with tasks shows small button on hover
- [x] Small button stays at top when scrolling
- [x] Buttons have proper hover effects
- [x] Animations are smooth and polished
- [x] Works on all calendar columns
- [x] Responsive sizing on mobile
- [x] Accessibility (keyboard, titles)

## Next Steps

To fully integrate with task creation:

1. **Connect to task creation modal/panel**
2. **Pre-fill due date** in the form
3. **Pre-select current project**
4. **Handle success callback** to refresh calendar
5. **Add loading state** during task creation

## Example Usage

```typescript
// In your parent component or service
openCreateTaskForDate(date: Date): void {
  const formattedDate = date.toISOString().split('T')[0];
  
  this.newTask = {
    projectId: this.projectId(),
    dueDate: formattedDate,
    // ... other defaults
  };
  
  this.showCreateModal = true;
}
```

## Visual Preview

### Empty Day (Before Hover)
```
┌──────────────┐
│   October    │
│              │
│     📅       │
│      —       │
│              │
└──────────────┘
```

### Empty Day (On Hover)
```
┌──────────────┐
│   October    │
│              │
│   ┌─────┐    │
│   │  +  │ ← Blue gradient circle
│   └─────┘    │
│              │
└──────────────┘
```

### Day with Tasks (On Hover)
```
┌──────────────┐
│  ⊕ Add Task  │ ← Sticky button
├──────────────┤
│  [Task 1]    │
│  [Task 2]    │
│  [Task 3]    │
└──────────────┘
```

This feature makes task creation intuitive and quick - just hover and click! 🎯
