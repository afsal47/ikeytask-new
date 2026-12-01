# Centralized Task Constants

## Overview
Created a centralized constants file to ensure consistency across the entire application. All task-related options (status, priority, time, repeat) are now defined in one place and reused everywhere.

## Problem Solved
**Before:** Status, priority, and time options were duplicated in multiple components:
- ❌ `project-detail.component.ts` - Task creation form
- ❌ `task-detail-panel.component.ts` - Task editing panel
- ❌ Potential inconsistencies between components
- ❌ Maintenance nightmare when updating options
- ❌ Different emojis/labels in different places

**After:** Single source of truth:
- ✅ `core/constants/task.constants.ts` - One place to maintain
- ✅ All components import from same constants
- ✅ Guaranteed consistency across app
- ✅ Easy to update and maintain
- ✅ Type-safe with TypeScript interfaces

## Files Created

### 1. `/core/constants/task.constants.ts`
The main constants file containing all task-related options.

**Exports:**
- `TASK_STATUS_OPTIONS` - Array of 10 status options
- `TASK_PRIORITY_OPTIONS` - Array of 6 priority options
- `ESTIMATED_TIME_OPTIONS` - Array of 10 time options
- `REPEAT_OPTIONS` - Array of 8 repeat options
- `StatusOption` - TypeScript interface
- `PriorityOption` - TypeScript interface
- `TimeOption` - TypeScript interface
- `RepeatOption` - TypeScript interface
- Helper functions for lookups

### 2. `/core/constants/index.ts`
Barrel export file for easy imports.

## Constants Defined

### Task Status Options (10)
```typescript
TASK_STATUS_OPTIONS = [
  { value: 'New task', label: 'New task', emoji: '📋' },
  { value: 'Scheduled', label: 'Scheduled', emoji: '📅' },
  { value: 'In Progress', label: 'In Progress', emoji: '🛠️' },
  { value: 'Completed', label: 'Completed', emoji: '✅' },
  { value: 'Backlog', label: 'Backlog', emoji: '📦' },
  { value: 'To Do', label: 'To Do', emoji: '📝' },
  { value: 'In Review', label: 'In Review', emoji: '👀' },
  { value: 'Testing', label: 'Testing', emoji: '🧪' },
  { value: 'Done', label: 'Done', emoji: '✔️' },
  { value: 'Blocked', label: 'Blocked', emoji: '🚫' }
];
```

### Task Priority Options (6)
```typescript
TASK_PRIORITY_OPTIONS = [
  { value: 'None', label: 'None', emoji: '➖' },
  { value: 'Critical', label: 'Critical', emoji: '🔴' },
  { value: 'High', label: 'High', emoji: '🔥' },
  { value: 'Medium', label: 'Medium', emoji: '🟡' },
  { value: 'Low', label: 'Low', emoji: '🟢' },
  { value: 'Lowest', label: 'Lowest', emoji: '🔵' }
];
```

### Estimated Time Options (10)
```typescript
ESTIMATED_TIME_OPTIONS = [
  { value: 0.25, label: '15 min' },
  { value: 0.5, label: '30 min' },
  { value: 0.75, label: '45 min' },
  { value: 1, label: '1 hour' },
  { value: 1.5, label: '1:30 hours' },
  { value: 2, label: '2:00 hours' },
  // ... up to 10 hours
];
```

### Repeat Options (8)
```typescript
REPEAT_OPTIONS = [
  { value: 'after-completion', label: 'After completion', iconType: 'check' },
  { value: 'time-based', label: 'Time-based', iconType: 'clock' },
  { value: 'daily', label: 'Every day', iconType: 'calendar' },
  { value: 'workday', label: 'Every workday', iconType: 'briefcase' },
  { value: 'weekly', label: 'Every week', iconType: 'calendar' },
  { value: 'monthly', label: 'Every month', iconType: 'calendar' },
  { value: 'yearly', label: 'Every year', iconType: 'calendar' },
  { value: 'custom', label: 'Customize repeat', iconType: 'settings' }
];
```

## TypeScript Interfaces

### StatusOption
```typescript
interface StatusOption {
  value: string;    // Internal value
  label: string;    // Display label
  emoji: string;    // Unicode emoji
}
```

### PriorityOption
```typescript
interface PriorityOption {
  value: string;    // Internal value
  label: string;    // Display label
  emoji: string;    // Unicode emoji
}
```

### TimeOption
```typescript
interface TimeOption {
  value: number;    // Hours (decimal)
  label: string;    // Display label
}
```

### RepeatOption
```typescript
interface RepeatOption {
  value: string;    // Internal value
  label: string;    // Display label
  iconType: string; // Icon identifier
}
```

## Helper Functions

### getStatusOption(value: string)
Returns the status option object for a given value.
```typescript
const status = getStatusOption('In Progress');
// Returns: { value: 'In Progress', label: 'In Progress', emoji: '🛠️' }
```

### getPriorityOption(value: string)
Returns the priority option object for a given value.
```typescript
const priority = getPriorityOption('High');
// Returns: { value: 'High', label: 'High', emoji: '🔥' }
```

### getTimeOption(value: number)
Returns the time option object for a given value.
```typescript
const time = getTimeOption(2);
// Returns: { value: 2, label: '2:00 hours' }
```

### formatTimeValue(hours: number)
Formats a time value to a display string.
```typescript
formatTimeValue(2);     // Returns: "2:00 hours"
formatTimeValue(5.5);   // Returns: "5.5h"
formatTimeValue(null);  // Returns: "0h"
```

## Usage Examples

### In Task Detail Panel
```typescript
import { 
  TASK_STATUS_OPTIONS, 
  TASK_PRIORITY_OPTIONS, 
  ESTIMATED_TIME_OPTIONS 
} from '../../../core/constants/task.constants';

export class TaskDetailPanelComponent {
  statusOptions = TASK_STATUS_OPTIONS;
  priorityOptions = TASK_PRIORITY_OPTIONS;
  estimatedTimeOptions = ESTIMATED_TIME_OPTIONS;
}
```

### In Project Detail (Task Creation)
```typescript
import { 
  TASK_STATUS_OPTIONS, 
  TASK_PRIORITY_OPTIONS, 
  ESTIMATED_TIME_OPTIONS,
  REPEAT_OPTIONS
} from '../../../core/constants/task.constants';

export class ProjectDetailComponent {
  statusOptions = TASK_STATUS_OPTIONS;
  priorityOptions = TASK_PRIORITY_OPTIONS;
  estimatedTimeOptions = ESTIMATED_TIME_OPTIONS;
  repeatOptions = REPEAT_OPTIONS;
}
```

### In Any Other Component
```typescript
import { TASK_STATUS_OPTIONS, getStatusOption } from '@core/constants';

// Use the options
const statuses = TASK_STATUS_OPTIONS;

// Use helper function
const currentStatus = getStatusOption(task.status);
console.log(currentStatus?.emoji); // 📋
```

## Components Updated

### 1. Task Detail Panel Component
**File:** `features/tasks/task-detail-panel/task-detail-panel.component.ts`

**Before:** ~40 lines of duplicated options  
**After:** 3 lines importing constants

**Changes:**
- Removed local statusOptions array
- Removed local priorityOptions array
- Removed local estimatedTimeOptions array
- Imported from shared constants
- Added TypeScript types

### 2. Project Detail Component
**File:** `features/projects/project-detail/project-detail.component.ts`

**Before:** ~40 lines of duplicated options  
**After:** 4 lines importing constants

**Changes:**
- Removed local statusOptions array
- Removed local priorityOptions array
- Removed local estimatedTimeOptions array
- Removed local repeatOptions array
- Imported from shared constants
- Added TypeScript types

## Benefits

### 1. Consistency ✅
- **Same options everywhere** - No more mismatches between components
- **Same emojis everywhere** - Unified visual language
- **Same labels everywhere** - Consistent terminology

### 2. Maintainability ✅
- **Single source of truth** - Update once, apply everywhere
- **Easy to add options** - Add to one file, available everywhere
- **Easy to modify** - Change in one place, consistent everywhere
- **Easy to remove** - Remove from one file, gone everywhere

### 3. Type Safety ✅
- **TypeScript interfaces** - Compile-time type checking
- **Autocomplete** - IDE suggestions for properties
- **Type guards** - Prevent invalid values
- **Documentation** - Self-documenting code

### 4. Code Quality ✅
- **DRY principle** - Don't Repeat Yourself
- **Clean code** - Less duplication
- **Better testing** - Test constants once
- **Easier refactoring** - Change structure in one place

### 5. Developer Experience ✅
- **Quick imports** - Import from one place
- **Clear naming** - SCREAMING_SNAKE_CASE for constants
- **Helper functions** - Utility methods for common operations
- **Barrel exports** - Clean import paths

## Future Extensions

### Adding New Options
To add a new status option:

1. Open `core/constants/task.constants.ts`
2. Add to `TASK_STATUS_OPTIONS` array:
```typescript
{ value: 'On Hold', label: 'On Hold', emoji: '⏸️' }
```
3. Save - automatically available everywhere!

### Adding New Categories
To add a new category (e.g., Task Categories):

1. Add interface:
```typescript
export interface CategoryOption {
  value: string;
  label: string;
  color: string;
}
```

2. Add constant:
```typescript
export const TASK_CATEGORY_OPTIONS: CategoryOption[] = [
  { value: 'frontend', label: 'Frontend', color: '#3b82f6' },
  { value: 'backend', label: 'Backend', color: '#10b981' },
  // ...
];
```

3. Export in barrel file
4. Import in components that need it

### Adding Helper Functions
To add new helper functions:

```typescript
// In task.constants.ts
export function isHighPriority(priority: string): boolean {
  return priority === 'Critical' || priority === 'High';
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    'New task': '#3b82f6',
    'In Progress': '#f59e0b',
    // ...
  };
  return colors[status] || '#6b7280';
}
```

## Migration Guide

### For Existing Components
If you have a component with local options:

**Before:**
```typescript
statusOptions = [
  { value: 'New task', label: 'New task', emoji: '📋' },
  // ...
];
```

**After:**
```typescript
import { TASK_STATUS_OPTIONS } from '@core/constants';

statusOptions = TASK_STATUS_OPTIONS;
```

### For New Components
When creating a new component:

```typescript
import { 
  TASK_STATUS_OPTIONS,
  StatusOption
} from '@core/constants';

export class MyComponent {
  statusOptions: StatusOption[] = TASK_STATUS_OPTIONS;
}
```

## Testing

### Unit Tests
Test the constants:
```typescript
import { 
  TASK_STATUS_OPTIONS, 
  getStatusOption 
} from '@core/constants';

describe('Task Constants', () => {
  it('should have 10 status options', () => {
    expect(TASK_STATUS_OPTIONS.length).toBe(10);
  });

  it('should find status by value', () => {
    const status = getStatusOption('In Progress');
    expect(status?.emoji).toBe('🛠️');
  });
});
```

## Best Practices

### ✅ DO:
- Import from `@core/constants`
- Use the provided TypeScript interfaces
- Use helper functions when available
- Add new options to the constants file
- Keep emojis as Unicode escape sequences

### ❌ DON'T:
- Create local copies of options
- Hardcode status/priority values
- Modify constants in components
- Use different labels in different places
- Use raw emoji characters (use Unicode)

## File Structure

```
frontend-angular/
└── src/
    └── app/
        └── core/
            └── constants/
                ├── task.constants.ts    ← Main constants file
                └── index.ts             ← Barrel export
```

## Import Paths

### Full Path
```typescript
import { TASK_STATUS_OPTIONS } from '../../../core/constants/task.constants';
```

### Barrel Export
```typescript
import { TASK_STATUS_OPTIONS } from '../../../core/constants';
```

### With Path Alias (if configured)
```typescript
import { TASK_STATUS_OPTIONS } from '@core/constants';
```

## Breaking Changes
None - All changes are backward compatible. Existing code continues to work, we just replaced the local arrays with imports from the constants file.

## Performance
- ✅ No performance impact
- ✅ Constants are loaded once at startup
- ✅ Shared reference (not copied)
- ✅ Tree-shaking friendly

## Browser Compatibility
- ✅ All modern browsers
- ✅ ES6+ syntax
- ✅ Unicode emojis supported

---

**Status**: ✅ Complete and Ready for Use  
**Version**: 2.0.0 (Centralized Constants)  
**Date**: 2025-11-03  
**Impact**: Application-wide consistency improvement
