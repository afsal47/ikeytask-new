# Calendar - Outlined Buttons with Tooltips

## ✅ Updated: Outlined Style with Hover Tooltips

The empty day buttons have been redesigned with an **outlined style** and **hover tooltips** for a cleaner, more professional look.

## Visual Design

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

### On Hover (Outlined Buttons with Tooltips)
```
┌──────────────┐
│   October    │
│              │
│ ┌──────────┐ │
│ │Create Task│ │  ← Tooltip (dark gray)
│ └─────┬────┘ │
│  ┌────▼───┐  │
│  │ 📋 Task│  │  ← Outlined button (blue border)
│  └────────┘  │
│  ┌────────┐  │
│  │📅 Event│  │  ← Outlined button (purple border)
│  └────────┘  │
└──────────────┘
```

## Button Specifications

### Outlined Button Style

**Common Properties:**
```scss
Background: White (#ffffff)
Border: 2px solid (colored)
Border-radius: 8px
Padding: 12px 20px
Font-size: 14px
Font-weight: 600
Shadow: 0 2px 8px rgba(0, 0, 0, 0.08)
```

**Layout:**
- Icon and text **side by side** (horizontal)
- Icon: 20px × 20px
- Gap between icon and text: 8px

### Task Button (Blue Outline)
```scss
Border-color: #3b82f6 (blue)
Color: #3b82f6 (blue)
Background: #ffffff (white)

Hover:
  Background: #eff6ff (light blue)
  Border-color: #2563eb (darker blue)
  Transform: translateY(-2px)
  Shadow: 0 4px 16px rgba(0, 0, 0, 0.12)

Active:
  Background: #dbeafe (lighter blue)
```

### Event Button (Purple Outline)
```scss
Border-color: #8b5cf6 (purple)
Color: #8b5cf6 (purple)
Background: #ffffff (white)

Hover:
  Background: #f5f3ff (light purple)
  Border-color: #7c3aed (darker purple)
  Transform: translateY(-2px)
  Shadow: 0 4px 16px rgba(0, 0, 0, 0.12)

Active:
  Background: #ede9fe (lighter purple)
```

## Tooltip Specifications

### Design
```scss
Background: #1f2937 (dark gray)
Color: #ffffff (white)
Padding: 6px 12px
Border-radius: 6px
Font-size: 12px
Font-weight: 500
Shadow: 0 4px 12px rgba(0, 0, 0, 0.15)
```

### Position
- Appears **above** the button
- Centered horizontally
- 8px gap from button top
- Arrow pointing down to button

### Animation
```scss
Default: opacity: 0, translateY(-4px)
Hover: opacity: 1, translateY(-8px)
Transition: 0.2s ease
```

### Arrow
```scss
Triangle pointing down
Color: #1f2937 (matches tooltip)
Size: 5px
```

## Layout Structure

### HTML Structure
```html
<div class="btn-wrapper">
  <button class="btn-create-outlined btn-task">
    <svg><!-- Icon --></svg>
    <span>Task</span>
  </button>
  <div class="tooltip">Create Task</div>
</div>
```

### Container
```scss
.action-buttons
  - Flex container (horizontal)
  - Gap: 12px
  - Centered absolutely
  - Scale animation on appear

.btn-wrapper
  - Relative positioning
  - Contains button + tooltip
  - Handles hover state
```

## Animation Details

### Empty Day Hover
```scss
Placeholder (—):
  - Opacity: 1.0 → 0.2
  - Transform: translateY(0) → translateY(-10px)
  - Duration: 0.3s

Buttons Container:
  - Opacity: 0 → 1
  - Transform: scale(0.9) → scale(1.0)
  - Duration: 0.3s cubic-bezier
```

### Button Hover
```scss
Button:
  - Transform: translateY(0) → translateY(-2px)
  - Shadow: increases
  - Background: colored tint
  - Duration: 0.3s

Icon:
  - Transform: scale(1.0) → scale(1.1)
  - Duration: 0.2s

Tooltip:
  - Opacity: 0 → 1
  - Transform: translateY(-4px) → translateY(-8px)
  - Visibility: hidden → visible
  - Duration: 0.2s
```

### Button Click
```scss
Transform: translateY(-2px) → translateY(0)
Background: darker tint
Shadow: reduces
Duration: instant
```

## Color Palette

### Task Button (Blue)
| State | Border | Text | Background |
|-------|--------|------|------------|
| Normal | #3b82f6 | #3b82f6 | #ffffff |
| Hover | #2563eb | #2563eb | #eff6ff |
| Active | #2563eb | #2563eb | #dbeafe |

### Event Button (Purple)
| State | Border | Text | Background |
|-------|--------|------|------------|
| Normal | #8b5cf6 | #8b5cf6 | #ffffff |
| Hover | #7c3aed | #7c3aed | #f5f3ff |
| Active | #7c3aed | #7c3aed | #ede9fe |

### Tooltip
| Element | Color |
|---------|-------|
| Background | #1f2937 |
| Text | #ffffff |
| Arrow | #1f2937 |

## Interaction Flow

### 1. Default State
- Empty day shows calendar icon and "—"
- Buttons are hidden (opacity: 0)
- Tooltips are hidden

### 2. Hover on Empty Day
- Calendar icon fades to 20%
- Buttons scale in from center
- Buttons become interactive

### 3. Hover on Button
- Button lifts up 2px
- Icon scales to 1.1x
- Background gets colored tint
- Shadow increases
- Tooltip appears above with arrow

### 4. Move to Other Button
- Previous button returns to normal
- New button activates hover state
- Tooltip moves to new button

### 5. Click Button
- Button presses down
- Alert shows with date
- TODO: Open creation modal

### 6. Mouse Leave Empty Day
- Buttons scale out and fade
- Calendar icon returns
- All states reset

## Tooltip Content

### Task Button Tooltip
```
"Create Task"
```

### Event Button Tooltip
```
"Create Event"
```

Both tooltips:
- Dark gray background
- White text
- Appears on hover
- Positioned above button
- Has downward arrow

## CSS Classes

```scss
.empty-day                    // Container
  &:hover                     // Triggers animations

.empty-day-content            // Icon + dash wrapper
                             // Fades on hover

.action-buttons               // Buttons container

.btn-wrapper                  // Individual button wrapper
  &:hover .tooltip           // Shows tooltip

.btn-create-outlined          // Base button style (outlined)
  &:hover                     // Hover effects
  &:active                    // Click feedback

.btn-task                     // Blue outline variant
.btn-event                    // Purple outline variant

.tooltip                      // Tooltip bubble
  &::after                    // Tooltip arrow
```

## Responsive Behavior

### Desktop (>1024px)
- Buttons: Full size (padding 12px 20px)
- Font: 14px
- Tooltips: Always visible on hover
- Full animations

### Tablet (768-1024px)
- Buttons: Slightly smaller padding
- Font: 13px
- Tooltips: Visible
- Maintained animations

### Mobile (<768px)
- Buttons: Compact (padding 10px 16px)
- Font: 12px
- Tooltips: Still visible on hover/tap
- Simplified animations

## Accessibility

✅ **Keyboard Navigation**
- Buttons are focusable via Tab
- Focus states visible
- Enter/Space triggers action

✅ **Screen Readers**
- Buttons have clear text labels
- Tooltips provide additional context
- Semantic HTML (button elements)

✅ **Visual Indicators**
- Clear hover states
- Color + icon + text (not just color)
- Sufficient contrast ratios

✅ **Touch Friendly**
- Large touch targets (44px+ height)
- Clear active states
- Good spacing between buttons

## Advantages of Outlined Style

1. **Cleaner Look**: Less visual weight, more elegant
2. **Better Contrast**: White background stands out on gray
3. **Color Association**: Blue for tasks, purple for events
4. **Modern Design**: Follows current UI trends
5. **Clear Affordance**: Obvious clickable buttons
6. **Tooltip Clarity**: Explains action before clicking
7. **Hover Feedback**: Multiple visual cues (lift, tint, tooltip)

## Comparison: Filled vs Outlined

| Aspect | Filled (Previous) | Outlined (Current) |
|--------|-------------------|-------------------|
| **Visual Weight** | Heavy, bold | Light, clean |
| **Background** | Gradient colors | White |
| **Border** | None | 2px colored |
| **Size** | 80×80px vertical | Compact horizontal |
| **Labels** | Below icon | Next to icon |
| **Tooltips** | None | Hover tooltips |
| **Style** | Bold, prominent | Elegant, subtle |

## Testing Checklist

- [x] Buttons have outlined style (2px border)
- [x] Task button has blue outline
- [x] Event button has purple outline
- [x] Backgrounds are white
- [x] Icons and text are colored to match border
- [x] Tooltips appear on button hover
- [x] Tooltips say "Create Task" and "Create Event"
- [x] Tooltips have dark background and arrow
- [x] Buttons lift on hover (2px)
- [x] Backgrounds get colored tint on hover
- [x] Icons scale up on hover
- [x] Click shows correct alert
- [x] Animations are smooth
- [x] Works on all empty days

## Integration Notes

The button functionality remains the same:
- Task button → `openCreateTaskForDate(date)`
- Event button → `openCreateEventForDate(date)`

Ready to integrate with your task/event creation modals!

## Summary

✨ **Outlined buttons** with colored borders (blue/purple)
✨ **White backgrounds** with colored tints on hover
✨ **Hover tooltips** with arrows ("Create Task" / "Create Event")
✨ **Horizontal layout** (icon + text side by side)
✨ **Lift animation** on hover with enhanced shadow
✨ **Clean, modern design** following best practices

The outlined style provides a more sophisticated, professional look while maintaining excellent usability! 🎨
