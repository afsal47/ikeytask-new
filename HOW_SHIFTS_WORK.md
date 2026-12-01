# How Shifts Work - Functional Overview

## 🎯 What is a Shift?

A **shift** defines when an employee is supposed to work. It's like a work schedule that tells the system:
- "This employee works from 9 AM to 5 PM, Monday to Friday"
- "This employee works night shift from 10 PM to 6 AM"
- "This employee has a flexible schedule"

---

## 📅 The Shift System in Simple Terms

### 1. **Shift Templates** (The Blueprint)
Think of this as a **reusable work schedule pattern**.

**Example:**
- **Morning Shift**: 9:00 AM - 5:00 PM, Monday to Friday
- **Night Shift**: 10:00 PM - 6:00 AM, Monday to Friday
- **Flexible Shift**: No restrictions (can work any time)

**Why Templates?**
- Instead of creating the same schedule 100 times for 100 employees, create it once and reuse it
- Easy to update: Change the template once, affects all employees using it

### 2. **Assigning Shifts to Employees**
This is where you say: "John works the Morning Shift starting from January 1st"

**What happens:**
- John gets assigned to "Morning Shift" template
- Starting from January 1st, John's work hours are 9 AM - 5 PM
- The system knows: "John can only use the timer between 9 AM and 5 PM"

**Date Ranges:**
- Start Date: When the shift assignment begins
- End Date: When it ends (or NULL = ongoing, never ends)

**Example Scenarios:**
- John assigned Morning Shift from Jan 1, 2025 → ongoing (no end date)
- Sarah assigned Night Shift from Jan 1 to Dec 31, 2025 → temporary assignment
- Mike assigned Flexible Shift from Jan 1, 2025 → can work any time

### 3. **Shift Exceptions** (Special Days)
Sometimes the normal schedule doesn't apply.

**Examples:**
- **Holiday**: December 25th - John works 10 AM - 2 PM instead of 9 AM - 5 PM
- **Overtime**: Saturday - John works 9 AM - 1 PM (normally doesn't work weekends)
- **Special Project**: One day John needs to work 8 AM - 6 PM instead of 9 AM - 5 PM

**How it works:**
- The exception overrides the normal shift for that specific day
- System uses exception times instead of template times
- After that day, goes back to normal shift

---

## ⏱️ How Shifts Control the Timer

### Scenario 1: Normal Day - Within Shift Hours ✅

**Time: 10:30 AM**
- John's shift: 9:00 AM - 5:00 PM
- Current time: 10:30 AM (within shift)
- **Result**: John can start the timer ✅

**What happens:**
1. User clicks "Start Timer"
2. System checks: "Is it between 9 AM and 5 PM?" → YES
3. Timer starts successfully
4. Timer will run until John stops it OR until 5:00 PM (auto-stop)

---

### Scenario 2: Before Shift Starts ❌

**Time: 8:00 AM**
- John's shift: 9:00 AM - 5:00 PM
- Current time: 8:00 AM (before shift)
- **Result**: Timer is BLOCKED ❌

**What happens:**
1. User clicks "Start Timer"
2. System checks: "Is it between 9 AM and 5 PM?" → NO (it's 8 AM)
3. **Error message**: "Your shift starts at 9:00 AM. Timer can only be started during shift hours."
4. Timer does NOT start
5. User must wait until 9:00 AM

---

### Scenario 3: After Shift Ends ❌

**Time: 6:00 PM**
- John's shift: 9:00 AM - 5:00 PM
- Current time: 6:00 PM (after shift)
- **Result**: Timer is BLOCKED ❌

**What happens:**
1. User clicks "Start Timer"
2. System checks: "Is it between 9 AM and 5 PM?" → NO (it's 6 PM)
3. **Error message**: "Your shift ended at 5:00 PM. Timer cannot be started outside shift hours."
4. Timer does NOT start
5. User must wait until next shift (tomorrow at 9 AM)

---

### Scenario 4: Timer Running When Shift Ends ⚠️

**Time: 4:45 PM**
- John's shift: 9:00 AM - 5:00 PM
- Timer started at: 2:00 PM
- Current time: 4:45 PM (15 minutes before shift ends)
- **Result**: Timer is running, but shift ends soon

**What happens:**
1. Timer is running normally
2. At 5:00 PM (shift end time):
   - Timer **automatically stops**
   - Time logged: 3 hours (2:00 PM to 5:00 PM)
   - **Notification**: "Timer auto-stopped at shift end (5:00 PM)"
3. User cannot restart timer until next shift

**Why auto-stop?**
- Prevents logging time outside shift hours
- Ensures accurate time tracking
- Maintains compliance with work schedules

---

### Scenario 5: Break Time (Optional)

**Time: 12:30 PM**
- John's shift: 9:00 AM - 5:00 PM
- Break time: 12:00 PM - 1:00 PM
- Current time: 12:30 PM (during break)
- **Result**: Depends on configuration

**Option A: Block Timer During Break**
- Timer is BLOCKED ❌
- Message: "Break time: 12:00 PM - 1:00 PM. Timer cannot be started during break."

**Option B: Allow Timer During Break**
- Timer can start ✅
- But time might be tracked separately as "break time"

---

### Scenario 6: No Shift Assigned

**Time: 10:00 AM**
- John has NO shift assignment
- Current time: 10:00 AM
- **Result**: Depends on system configuration

**Option A: Strict Mode** (Block everything)
- Timer is BLOCKED ❌
- Message: "No active shift assigned. Please contact your administrator."

**Option B: Flexible Mode** (Allow with warning)
- Timer can start ✅
- Warning: "No shift assigned. Timer usage is not restricted."
- Time is logged normally

**Option C: Use Default Shift**
- System uses a default shift template
- Timer works as if default shift is assigned

---

## 🔄 Daily Workflow Example

### John's Typical Day (Morning Shift: 9 AM - 5 PM)

**8:00 AM** - John tries to start timer
- ❌ **Blocked**: "Your shift starts at 9:00 AM"

**9:00 AM** - Shift starts
- ✅ John can now start timer
- John starts working on Task #123

**12:00 PM** - Lunch break
- John stops timer (or it auto-stops if break enforcement is on)
- Takes 1 hour break

**1:00 PM** - Back from break
- ✅ John can start timer again
- Continues working on Task #123

**4:45 PM** - 15 minutes before shift ends
- ⚠️ Timer is still running
- System shows warning: "Shift ends in 15 minutes"

**5:00 PM** - Shift ends
- ⚠️ Timer **automatically stops**
- Notification: "Timer auto-stopped at shift end"
- Time logged: 7 hours total (9 AM - 12 PM = 3 hours, 1 PM - 5 PM = 4 hours)

**6:00 PM** - John tries to start timer again
- ❌ **Blocked**: "Your shift ended at 5:00 PM"

**Next Day 9:00 AM** - New shift starts
- ✅ John can start timer again

---

## 🌍 Handling Different Scenarios

### Multiple Shifts Per Day
**Question**: Can an employee have two shifts in one day?
- **Example**: Morning shift (9 AM - 1 PM) and Evening shift (5 PM - 9 PM)

**How it works:**
- Employee can start timer during either shift period
- Timer must stop at the end of each shift
- Gap between shifts = no timer allowed

### Shift Spanning Midnight
**Example**: Night shift (10:00 PM - 6:00 AM)

**How it works:**
- Shift starts: Today 10:00 PM
- Shift ends: Tomorrow 6:00 AM
- Timer can run across midnight
- System handles the date change correctly

### Weekend Shifts
**Example**: Some employees work weekends

**How it works:**
- Shift template defines working days (e.g., "1,2,3,4,5,6,7" = all days)
- Timer only works on defined working days
- Saturday/Sunday blocked if not in working days

### Timezone Differences
**Example**: Employee in New York, but company in London

**How it works:**
- Shift times stored in employee's timezone (or company timezone)
- System converts current time to correct timezone
- Validates timer start against shift times in correct timezone

---

## 🎛️ Configuration Options

### Workspace-Level Settings

**1. Enforcement Mode**
- **Strict**: Block ALL timers outside shift hours
- **Flexible**: Allow timers with warnings
- **Off**: No shift restrictions (timers work anytime)

**2. Auto-Stop at Shift End**
- **On**: Timer automatically stops when shift ends
- **Off**: Timer continues running (but might flag as overtime)

**3. Break Time Enforcement**
- **On**: Block timers during break times
- **Off**: Allow timers during breaks

**4. No Shift Assignment Behavior**
- **Block**: Don't allow timers without shift
- **Allow**: Allow timers with warning
- **Use Default**: Use default shift template

---

## 📊 Real-World Examples

### Example 1: Office Worker
- **Shift**: Morning Shift (9 AM - 5 PM, Mon-Fri)
- **Break**: 12 PM - 1 PM
- **Behavior**: 
  - Can start timer 9 AM - 12 PM ✅
  - Blocked during lunch 12 PM - 1 PM ❌
  - Can start timer 1 PM - 5 PM ✅
  - Blocked after 5 PM ❌
  - Blocked on weekends ❌

### Example 2: Night Shift Worker
- **Shift**: Night Shift (10 PM - 6 AM, Mon-Fri)
- **Behavior**:
  - Can start timer 10 PM - 11:59 PM ✅
  - Timer continues past midnight ✅
  - Can start timer 12:01 AM - 6 AM ✅
  - Blocked 6 AM - 10 PM ❌

### Example 3: Flexible Worker
- **Shift**: Flexible Shift (No restrictions)
- **Behavior**:
  - Can start timer ANYTIME ✅
  - No restrictions
  - Used for remote workers, freelancers, etc.

### Example 4: Part-Time Worker
- **Shift**: Part-Time (9 AM - 1 PM, Mon-Wed-Fri only)
- **Behavior**:
  - Can start timer Mon/Wed/Fri, 9 AM - 1 PM ✅
  - Blocked on Tue/Thu/Sat/Sun ❌
  - Blocked Mon/Wed/Fri after 1 PM ❌

---

## 🔍 How the System Determines Shift Times

When a user tries to start a timer, the system follows this logic:

```
1. Check: Does user have an active shift assignment for TODAY?
   │
   ├─→ NO: Use default behavior (block/allow/default shift)
   │
   └─→ YES: Continue to step 2

2. Check: Is there a shift exception for TODAY?
   │
   ├─→ YES: Use exception times (override normal shift)
   │
   └─→ NO: Continue to step 3

3. Check: Does the shift assignment have override times?
   │
   ├─→ YES: Use override times
   │
   └─→ NO: Use shift template times

4. Calculate effective shift times:
   - Start Time: From exception OR override OR template
   - End Time: From exception OR override OR template
   - Working Days: From template

5. Check current time against effective shift times:
   - Is today a working day? → NO = BLOCK
   - Is current time >= start time? → NO = BLOCK
   - Is current time <= end time? → NO = BLOCK
   - Is during break time? → YES = BLOCK (if enforced)
   - All checks pass? → ALLOW timer start
```

---

## 💡 Key Concepts

### 1. **Shift Template** = The Pattern
- Like a cookie cutter
- Defines the shape (9 AM - 5 PM, Mon-Fri)
- Reusable for many employees

### 2. **Shift Assignment** = Applying the Pattern
- Like cutting the cookie
- "John uses the Morning Shift pattern starting Jan 1st"
- Can have overrides (different times for this specific person)

### 3. **Shift Exception** = Special Case
- Like a custom cookie for one day
- "On Dec 25th, John works 10 AM - 2 PM instead"
- Overrides normal shift for that day only

### 4. **Timer Restriction** = Enforcement
- The system enforces: "You can only time work during your shift"
- Prevents logging time outside work hours
- Maintains accurate time tracking

---

## ❓ Common Questions

**Q: What if an employee works overtime?**
A: Create a shift exception for that day with extended hours, or use a separate "Overtime Shift" template.

**Q: What if an employee forgets to stop the timer?**
A: Timer auto-stops at shift end, preventing logging time outside shift hours.

**Q: Can employees have different shifts on different days?**
A: Yes, create multiple shift assignments with different date ranges, or use shift exceptions.

**Q: What happens to timers already running when shift restrictions are enabled?**
A: Existing running timers continue, but new timer starts are restricted. Optionally, system can validate and auto-stop existing timers.

**Q: Can admins override shift restrictions?**
A: Yes, admins can start timers for users or disable restrictions for specific users/workspaces.

---

## 🎯 Summary

**Shifts = Work Schedule**
- Define when employees are supposed to work
- Templates = reusable patterns
- Assignments = applying patterns to employees
- Exceptions = special days

**Timer Restrictions = Enforcement**
- Timer can only start during shift hours
- Timer auto-stops at shift end
- Prevents logging time outside work schedule
- Maintains accurate time tracking

**The Goal:**
Ensure employees only log time during their scheduled work hours, maintaining accurate time tracking and compliance with work schedules.

---

**This is how shifts work functionally. The database models are just the technical way to store this information.**

