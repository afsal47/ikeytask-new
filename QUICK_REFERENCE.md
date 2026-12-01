# Quick Reference: Timer & Start Date Features

## 🎯 What Changed?

### Before:
- ❌ Multiple timers could run simultaneously
- ❌ Start date could be changed while timer running
- ❌ No warning when starting conflicting timers

### After:
- ✅ Only ONE timer can run at a time
- ✅ Start date LOCKED when timer is running
- ✅ Clear warnings and notifications

## 🔧 Files Changed

| File | Purpose | Lines Changed |
|------|---------|---------------|
| `timer.service.ts` | Global timer manager | +106 (NEW) |
| `task-detail-panel.component.ts` | Timer logic & notifications | +95 |
| `task-detail-panel.component.html` | UI for start date & notifications | +81 |
| `task-detail-panel.component.scss` | Styling for locked field & toasts | +127 |

## 📋 New Features

### 1. Start Date Field
**Location**: Task Detail Panel → Properties → "Start date" (new row)

**States**:
- **Unlocked** (no timer): Normal date picker, can edit/clear
- **Locked** (timer running): Grayed out, lock icon 🔒, no editing

### 2. Single Timer Rule
**Behavior**: When timer running on Task A:
- ✅ Can view Task A start date (but not edit)
- ✅ Can view other tasks normally
- ❌ Cannot start timer on Task B
- ⚠️ Warning shown: "Timer is already running for Task A"

### 3. Toast Notifications
**Types**:
- 🟢 **Success**: Timer started/stopped, time logged
- 🟠 **Warning**: Tried to start second timer
- 🔴 **Error**: Failed operations
- 🔵 **Info**: General information

## 🧪 Quick Test

```
1. Open any task → Click "Start timer"
   Expected: ✅ Timer starts, start date locks

2. Try to edit start date
   Expected: ❌ Disabled, lock icon shows

3. Open another task → Click "Start timer"
   Expected: ⚠️ Warning notification, timer doesn't start

4. Stop first timer
   Expected: ✅ Time saved, start date unlocks
```

## 💡 Tips

- **Timer persists** across page refreshes
- **24-hour limit** on timer sessions
- **Lock icon tooltip** explains why field is disabled
- **Toast auto-closes** after 4 seconds

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| Timer doesn't persist | Check localStorage is enabled |
| Start date still editable | Verify timer is actually running |
| No warning on second timer | Clear localStorage and retry |
| Lock icon not showing | Check CSS is loading properly |

## 📱 UI Elements

### Lock Icon
```
🔒 Amber-colored lock icon
Appears when: Timer is running
Tooltip: "Cannot change start date while timer is running"
```

### Toast Position
```
Top-right corner
Slides in from right
Auto-dismisses: 4s
Manual close: X button
```

## 🔄 State Flow

```
Timer Off → Start Date: ✏️ Editable
    ↓ [Start Timer]
Timer On → Start Date: 🔒 Locked
    ↓ [Stop Timer]
Timer Off → Start Date: ✏️ Editable
```

## 📊 localStorage Keys

```javascript
activeTaskTimer      // Timer start time (ISO)
activeTaskTimerId    // Task ID with timer
activeTaskTimerTitle // Task name (for warnings)
```

---

**Need More Details?** See:
- `TIMER_RESTRICTIONS_FEATURE.md` - Full documentation
- `IMPLEMENTATION_SUMMARY.md` - Implementation details
