# User Shift Assignment - Options & Methods

## How to Assign Shifts to Users

### Option 1: Manual Assignment (One User at a Time) ✅
**What it is:**
- Assign a shift to a single user
- Specify start date and optional end date
- Can override shift times for that specific user

**When to use:**
- Individual employee assignments
- Custom schedules for specific users
- Temporary shift changes

**Example:**
```
User: John Doe
Shift: Morning Shift (9 AM - 5 PM)
Start Date: 2025-01-01
End Date: (none - ongoing)
Override Times: (optional - use template times)
```

---

### Option 2: Bulk Assignment (Multiple Users) ⏳
**What it is:**
- Assign the same shift to multiple users at once
- Same start/end dates for all
- Faster for onboarding or team changes

**When to use:**
- New team members joining
- Team shift changes
- Department-wide schedule updates

**Example:**
```
Users: [John, Sarah, Mike, Lisa]
Shift: Morning Shift
Start Date: 2025-01-01
End Date: (none - ongoing)
```

---

### Option 3: Assignment with Date Ranges ✅
**What it is:**
- Assign shift for a specific period
- Automatically ends on a date
- Useful for temporary assignments

**When to use:**
- Temporary projects
- Seasonal workers
- Contract employees

**Example:**
```
User: John
Shift: Night Shift
Start Date: 2025-01-01
End Date: 2025-06-30 (6 months)
```

---

### Option 4: Override Times Per User ✅
**What it is:**
- Use shift template but with different times
- Template: 9 AM - 5 PM
- User override: 8 AM - 4 PM

**When to use:**
- User needs slightly different hours
- Part-time variations
- Flexible start times

**Example:**
```
User: Sarah
Shift Template: Morning Shift (9 AM - 5 PM)
Override Start: 8:00 AM
Override End: 4:00 PM
Result: Sarah works 8 AM - 4 PM (uses Morning Shift template)
```

---

### Option 5: Default Shift Assignment ⏳
**What it is:**
- Automatically assign default shift to new users
- Set in shift template (`isDefault = true`)
- Happens when user is created

**When to use:**
- Standard company hours
- Most employees work same shift
- Simplifies onboarding

---

## Current Implementation Status

### ✅ Available Now:
1. **Manual Assignment** - API endpoint ready
2. **Date Ranges** - Start/end date support
3. **Override Times** - Per-user time overrides
4. **View Assignments** - List all user shifts

### ⏳ Not Yet Implemented:
1. **Bulk Assignment** - Need to add endpoint
2. **Default Shift Auto-Assignment** - Need to add to user creation
3. **UI Components** - Need to create frontend

---

## Assignment Methods

### Method 1: Via API (Current)
```bash
POST /api/shifts/user-shifts
{
  "workspaceId": 1,
  "userId": 5,
  "shiftTemplateId": 1,
  "startDate": "2025-01-01",
  "endDate": null,  // or "2025-12-31"
  "overrideStartTime": null,  // or "08:00"
  "overrideEndTime": null     // or "16:00"
}
```

### Method 2: Via UI (To Be Created)
- User Shifts Management Page
- Assign shift to user form
- Calendar view of assignments
- Bulk assignment interface

---

## What We Need to Build

### Frontend Components:
1. **User Shifts List Page**
   - Table showing all assignments
   - Filter by user, workspace, shift
   - Edit/delete assignments

2. **Assign Shift Form**
   - Select user
   - Select shift template
   - Set start/end dates
   - Optional override times

3. **Bulk Assignment**
   - Select multiple users
   - Select shift template
   - Set dates for all

4. **Calendar View**
   - Visual calendar showing user shifts
   - See who works when
   - Identify gaps/overlaps

---

## Recommended Approach

### Phase 1: Basic Assignment (Now)
- Manual assignment via API ✅
- Simple UI form to assign shifts

### Phase 2: Enhanced Features (Later)
- Bulk assignment
- Calendar view
- Default shift auto-assignment
- Shift history/audit

---

## Quick Start Guide

**To assign a shift to a user:**
1. Create shift template (if not exists)
2. Call API: `POST /api/shifts/user-shifts`
3. Provide: userId, shiftTemplateId, workspaceId, startDate
4. User now has shift assigned!

**To view user's shift:**
- Call: `GET /api/shifts/user-shifts?userId=5`
- Or: `GET /api/shifts/users/5/current?workspaceId=1`

