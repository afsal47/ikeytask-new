# Shift & Timer System - Quick Overview

## 🎯 Goal
Restrict timer usage to employee shift hours and manage work shifts for users.

---

## 📊 System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    SHIFT TEMPLATES                          │
│  (Reusable shift definitions: Morning, Night, Flexible)     │
│  - Shift Name: "Morning Shift"                              │
│  - Start Time: 09:00                                        │
│  - End Time: 17:00                                          │
│  - Working Days: Mon-Fri                                    │
│  - Timezone: America/New_York                               │
└─────────────────────────────────────────────────────────────┘
                          │
                          │ assigned to
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                  USER SHIFT ASSIGNMENTS                      │
│  (User + Shift Template + Date Range)                       │
│  - User: John Doe                                           │
│  - Shift: Morning Shift                                     │
│  - Start Date: 2025-01-01                                   │
│  - End Date: NULL (ongoing)                                 │
│  - Override Times: Optional                                 │
└─────────────────────────────────────────────────────────────┘
                          │
                          │ can have
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                   SHIFT EXCEPTIONS                           │
│  (One-off changes: Holidays, Overtime)                       │
│  - User: John Doe                                           │
│  - Date: 2025-12-25                                         │
│  - Start Time: 10:00 (different from normal)                │
│  - End Time: 14:00                                          │
│  - Reason: "Holiday Schedule"                               │
└─────────────────────────────────────────────────────────────┘
                          │
                          │ affects
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    TIMER RESTRICTIONS                        │
│  (Timer can only start/run during shift hours)              │
│                                                              │
│  ✅ Timer Start: 09:30 (within shift) → ALLOWED            │
│  ❌ Timer Start: 08:00 (before shift) → BLOCKED            │
│  ❌ Timer Start: 18:00 (after shift) → BLOCKED              │
│  ⚠️  Timer Running: Auto-stop at 17:00 (shift end)          │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔄 Flow: Starting a Timer

```
User clicks "Start Timer"
         │
         ▼
┌────────────────────────┐
│ Check User's Shift    │
│ for Today             │
└────────────────────────┘
         │
         ├─→ No Shift? → [Configurable: Block or Allow]
         │
         ├─→ Has Shift? → Get Effective Times
         │                  │
         │                  ├─→ Check Exception for Today
         │                  ├─→ Check Override Times
         │                  └─→ Use Template Times
         │
         ▼
┌────────────────────────┐
│ Validate Current Time │
│ vs Shift Times        │
└────────────────────────┘
         │
         ├─→ Before Shift Start? → ❌ ERROR: "Shift starts at [TIME]"
         │
         ├─→ After Shift End? → ❌ ERROR: "Shift ended at [TIME]"
         │
         ├─→ During Break? → ❌ ERROR: "Break time: [TIME] - [TIME]"
         │
         └─→ Within Shift? → ✅ ALLOW → Start Timer
```

---

## 📋 Key Models

### ShiftTemplate
- **Purpose**: Define reusable shift patterns
- **Example**: "Morning Shift" (9 AM - 5 PM, Mon-Fri)
- **Fields**: name, code, startTime, endTime, workingDays, timezone

### UserShift
- **Purpose**: Assign shift to user with date range
- **Example**: John assigned to "Morning Shift" from Jan 1, 2025
- **Fields**: userId, shiftTemplateId, startDate, endDate, overrideTimes

### ShiftException
- **Purpose**: One-off shift changes
- **Example**: Holiday schedule on Dec 25
- **Fields**: userId, exceptionDate, startTime, endTime, reason

---

## ⚙️ Business Rules

### Rule 1: Timer Start Validation
```
IF current_time < shift_start_time:
    BLOCK: "Your shift starts at [TIME]"
    
ELSE IF current_time > shift_end_time:
    BLOCK: "Your shift ended at [TIME]"
    
ELSE IF during_break_time AND break_enforced:
    BLOCK: "Break time: [START] - [END]"
    
ELSE:
    ALLOW: Start timer
```

### Rule 2: Auto-Stop at Shift End
```
IF timer_running AND current_time >= shift_end_time:
    AUTO_STOP timer
    LOG duration up to shift_end_time
    NOTIFY user: "Timer auto-stopped at shift end"
```

### Rule 3: No Shift Assignment
```
IF user_has_no_shift:
    IF strict_mode:
        BLOCK all timers
    ELSE IF flexible_mode:
        ALLOW with warning
    ELSE IF default_shift_exists:
        USE default shift
```

---

## 🎨 UI Components Needed

### Shift Management
1. **Shift Templates Page**
   - List, create, edit, delete templates
   - Set default template

2. **User Shift Assignment Page**
   - Assign shifts to users
   - Calendar view of shift schedule
   - Edit/end assignments

3. **Shift Exceptions Page** (Optional)
   - Create exceptions for specific dates
   - View exception calendar

### Timer Integration
1. **Timer Component Updates**
   - Disable start button outside shift hours
   - Show shift status tooltip
   - Display shift end countdown
   - Auto-stop notifications

2. **Shift Status Widget**
   - Current shift info
   - Time until shift end
   - Next shift start time

---

## 🔌 API Endpoints

### Shift Templates
- `GET /api/shifts/templates` - List all
- `POST /api/shifts/templates` - Create
- `GET /api/shifts/templates/:id` - Get one
- `PUT /api/shifts/templates/:id` - Update
- `DELETE /api/shifts/templates/:id` - Delete

### User Shifts
- `GET /api/shifts/user-shifts` - List assignments
- `POST /api/shifts/user-shifts` - Assign shift
- `GET /api/shifts/users/:userId/current` - Get current shift
- `PUT /api/shifts/user-shifts/:id` - Update
- `DELETE /api/shifts/user-shifts/:id` - End assignment

### Timer (Updated)
- `POST /api/tasks/:taskId/timer/start` - **NEW**: Validates shift
- `GET /api/tasks/timer/shift-status` - **NEW**: Get shift status

---

## 🗄️ Database Schema (Simplified)

```prisma
ShiftTemplate {
  id, tenantId, workspaceId
  shiftName, shiftCode
  startTime, endTime
  workingDays, timezone
  breakStartTime, breakEndTime
  status
}

UserShift {
  id, tenantId, workspaceId
  userId, shiftTemplateId
  startDate, endDate
  overrideStartTime, overrideEndTime
  status
}

ShiftException {
  id, tenantId, workspaceId
  userId, exceptionDate
  startTime, endTime
  reason, notes
  status
}
```

---

## ⏱️ Implementation Timeline

```
Week 1: Database & Models
├─ Prisma schema
├─ Migrations
└─ DTOs

Week 2: Backend Services
├─ ShiftService
├─ Timer integration
└─ Tests

Week 3: API Endpoints
├─ Shift controllers
├─ Updated timer endpoints
└─ Documentation

Week 4: Frontend
├─ Shift management UI
├─ Timer integration
└─ Shift status widget

Week 5: Testing & Polish
├─ Integration tests
├─ Edge cases
└─ Documentation
```

---

## ❓ Key Decisions Needed

1. **Enforcement Mode**
   - [ ] Strict: Block all timers outside shifts
   - [ ] Flexible: Allow with warnings
   - [ ] Configurable per workspace

2. **No Shift Assignment**
   - [ ] Block timers
   - [ ] Allow with warning
   - [ ] Use default shift

3. **Break Times**
   - [ ] Block timers during breaks
   - [ ] Allow but track separately
   - [ ] Optional feature

4. **Timezone**
   - [ ] Per-user timezone
   - [ ] Per-workspace timezone
   - [ ] Per-shift timezone

---

## 📚 Related Documents

- **Full Planning**: `SHIFT_AND_TIMER_PLANNING.md`
- **Implementation Todos**: `SHIFT_IMPLEMENTATION_TODOS.md`
- **Timer Restrictions**: `TIMER_RESTRICTIONS_FEATURE.md`

---

**Status**: Planning Complete - Ready for Implementation  
**Next Step**: Review planning doc and answer key questions

