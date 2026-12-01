# Employee Shifts & Timer Restrictions - Planning Document

## Overview
This document outlines the planning for implementing an employee shift management system with timer restrictions based on shift schedules. This feature will allow organizations to:
- Define work shifts (e.g., Morning, Afternoon, Night, Flexible)
- Assign shifts to employees/users
- Restrict timer usage to shift hours
- Track time logs within shift boundaries
- Handle edge cases (shift overlaps, timezone, etc.)

---

## 1. Database Schema Design

### 1.1 Shift Template Model
**Purpose**: Define reusable shift templates (e.g., "Morning Shift", "Night Shift")

```prisma
model ShiftTemplate {
  id              Int      @id @default(autoincrement())
  tenantId        Int
  workspaceId     Int?     // NULL = global template, ID = workspace-specific
  shiftName       String   // e.g., "Morning Shift", "Night Shift"
  shiftCode       String   // e.g., "MORNING", "NIGHT", "FLEXIBLE"
  description     String?
  
  // Shift timing (24-hour format)
  startTime       String   // e.g., "09:00" (HH:mm format)
  endTime         String   // e.g., "17:00" (HH:mm format)
  
  // Days of week (comma-separated or JSON)
  // Option 1: Simple string "1,2,3,4,5" (Mon-Fri)
  // Option 2: JSON array [1,2,3,4,5]
  workingDays     String   // "1,2,3,4,5" or JSON array
  
  // Timezone support
  timezone        String?  @default("UTC") // e.g., "America/New_York"
  
  // Shift duration (calculated or explicit)
  durationHours   Float?   // Calculated: (endTime - startTime)
  
  // Break times (optional)
  breakStartTime  String?  // e.g., "12:00"
  breakEndTime    String?  // e.g., "13:00"
  breakDurationMinutes Int? // Calculated break duration
  
  // Status
  status          String   @default("Active") // Active, Inactive
  isDefault       Boolean  @default(false) // Default shift for new users
  
  // Metadata
  createdDate     DateTime @default(now())
  updatedDate     DateTime @updatedAt
  createdBy       Int
  
  // Relations
  tenant          Tenant           @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  workspace       Workspace?       @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  creator         User             @relation("ShiftTemplateCreator", fields: [createdBy], references: [id])
  userShifts      UserShift[]      // Users assigned to this shift template
  
  @@unique([tenantId, workspaceId, shiftCode]) // Shift code unique within tenant+workspace
  @@map("shift_templates")
}
```

### 1.2 User Shift Assignment Model
**Purpose**: Assign shifts to users with date ranges and exceptions

```prisma
model UserShift {
  id              Int      @id @default(autoincrement())
  tenantId        Int
  workspaceId     Int
  userId          Int
  shiftTemplateId Int
  
  // Date range for this shift assignment
  startDate       DateTime // When this shift assignment starts
  endDate         DateTime? // NULL = ongoing, DATE = ends on this date
  
  // Override times (optional - if different from template)
  overrideStartTime String? // Override template start time
  overrideEndTime   String? // Override template end time
  
  // Status
  status          String   @default("Active") // Active, Inactive, Suspended
  
  // Metadata
  assignedBy      Int      // Who assigned this shift
  createdDate     DateTime  @default(now())
  updatedDate     DateTime  @updatedAt
  
  // Relations
  tenant          Tenant        @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  workspace       Workspace    @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  user            User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  shiftTemplate   ShiftTemplate @relation(fields: [shiftTemplateId], references: [id], onDelete: Cascade)
  assigner        User         @relation("ShiftAssigner", fields: [assignedBy], references: [id])
  
  @@index([userId, status]) // For finding user's active shifts
  @@index([tenantId, workspaceId, userId, startDate]) // For date range queries
  @@map("user_shifts")
}
```

### 1.3 Shift Exception Model (Optional)
**Purpose**: Handle one-off shift changes (holidays, overtime, special days)

```prisma
model ShiftException {
  id              Int      @id @default(autoincrement())
  tenantId        Int
  workspaceId     Int
  userId          Int
  
  // Exception date and times
  exceptionDate   DateTime // Date of the exception
  startTime       String   // Override start time for this day
  endTime         String   // Override end time for this day
  
  // Reason
  reason          String?  // e.g., "Holiday", "Overtime", "Special Project"
  notes           String?
  
  // Status
  status          String   @default("Active") // Active, Cancelled
  
  // Metadata
  createdBy       Int
  createdDate     DateTime @default(now())
  updatedDate     DateTime @updatedAt
  
  // Relations
  tenant          Tenant    @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  workspace       Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  creator         User      @relation("ExceptionCreator", fields: [createdBy], references: [id])
  
  @@unique([userId, exceptionDate]) // One exception per user per day
  @@map("shift_exceptions")
}
```

### 1.4 Update User Model Relations
Add shift relations to existing User model:

```prisma
model User {
  // ... existing fields ...
  
  // Add these relations:
  shiftTemplatesCreated ShiftTemplate[] @relation("ShiftTemplateCreator")
  shiftsAssigned        UserShift[]
  shiftExceptions       ShiftException[]
  shiftsAssignedBy      UserShift[]      @relation("ShiftAssigner")
  exceptionsCreated     ShiftException[] @relation("ExceptionCreator")
}
```

### 1.5 Update Workspace Model Relations
Add shift relations to existing Workspace model:

```prisma
model Workspace {
  // ... existing fields ...
  
  // Add these relations:
  shiftTemplates  ShiftTemplate[]
  userShifts     UserShift[]
  shiftExceptions ShiftException[]
}
```

### 1.6 Update Tenant Model Relations
Add shift relations to existing Tenant model:

```prisma
model Tenant {
  // ... existing fields ...
  
  // Add these relations:
  shiftTemplates  ShiftTemplate[]
  userShifts     UserShift[]
  shiftExceptions ShiftException[]
}
```

---

## 2. Timer Restrictions Based on Shifts

### 2.1 Business Rules

#### Rule 1: Timer Can Only Start During Shift Hours
- User can only start a timer if current time is within their active shift hours
- Check both shift template times and any overrides
- Consider shift exceptions for the current day
- Account for timezone differences

#### Rule 2: Timer Auto-Stop at Shift End
- If timer is running when shift ends, automatically stop it
- Log a warning/notification about auto-stop
- Calculate duration up to shift end time

#### Rule 3: Timer Cannot Start Before Shift Start
- Prevent timer start if current time is before shift start time
- Show clear error message: "Your shift starts at [TIME]. Timer can only be started during shift hours."

#### Rule 4: Timer Cannot Start After Shift End
- Prevent timer start if current time is after shift end time
- Show clear error message: "Your shift ended at [TIME]. Timer cannot be started outside shift hours."

#### Rule 5: Handle Shift Overlaps
- If user has multiple active shifts (rare but possible), use the earliest start and latest end
- Or use the most recent shift assignment

#### Rule 6: No Shift Assignment
- If user has no active shift assignment:
  - Option A: Block all timer usage (strict mode)
  - Option B: Allow timer usage with warning (flexible mode)
  - Option C: Use default shift template if exists

#### Rule 7: Break Times
- Optionally prevent timer during break times
- Or allow timer but mark it differently

### 2.2 Validation Logic Flow

```
When user tries to start timer:
1. Get user's active shift assignment for today
   - Check UserShift table for active assignment covering today
   - Check ShiftException for today's override
   - Fall back to ShiftTemplate if no assignment

2. Calculate effective shift times
   - Use override times if present
   - Use exception times if present for today
   - Otherwise use template times

3. Get current time in shift timezone
   - Convert current UTC time to shift timezone
   - Compare with shift start/end times

4. Validate timer start
   - Current time >= shift start time? ✅
   - Current time <= shift end time? ✅
   - Not during break time? (if break enforcement enabled) ✅

5. If validation fails:
   - Return error with specific reason
   - Show user-friendly message
   - Suggest when they can start timer next

6. If validation passes:
   - Proceed with normal timer start logic
   - Store shift information with timer (optional)
```

---

## 3. API Endpoints Design

### 3.1 Shift Template Endpoints

#### GET `/api/shifts/templates`
- List all shift templates for tenant/workspace
- Query params: `workspaceId`, `status`, `isDefault`

#### POST `/api/shifts/templates`
- Create new shift template
- Body: `CreateShiftTemplateDto`

#### GET `/api/shifts/templates/:id`
- Get shift template details

#### PUT `/api/shifts/templates/:id`
- Update shift template

#### DELETE `/api/shifts/templates/:id`
- Delete shift template (soft delete by setting status to Inactive)

### 3.2 User Shift Assignment Endpoints

#### GET `/api/shifts/user-shifts`
- List user shift assignments
- Query params: `userId`, `workspaceId`, `status`, `startDate`, `endDate`

#### POST `/api/shifts/user-shifts`
- Assign shift to user
- Body: `CreateUserShiftDto`

#### GET `/api/shifts/user-shifts/:id`
- Get user shift assignment details

#### PUT `/api/shifts/user-shifts/:id`
- Update user shift assignment

#### DELETE `/api/shifts/user-shifts/:id`
- End user shift assignment (set endDate or status to Inactive)

#### GET `/api/shifts/users/:userId/current`
- Get user's current active shift for today
- Returns shift details with effective times

### 3.3 Shift Exception Endpoints

#### GET `/api/shifts/exceptions`
- List shift exceptions
- Query params: `userId`, `workspaceId`, `date`, `status`

#### POST `/api/shifts/exceptions`
- Create shift exception
- Body: `CreateShiftExceptionDto`

#### PUT `/api/shifts/exceptions/:id`
- Update shift exception

#### DELETE `/api/shifts/exceptions/:id`
- Cancel shift exception

### 3.4 Updated Timer Endpoints

#### POST `/api/tasks/:taskId/timer/start` (Modified)
- **NEW**: Check user's shift before starting timer
- Return error if outside shift hours
- Include shift information in response

#### POST `/api/tasks/:taskId/timer/stop` (Modified)
- **NEW**: Validate timer stop is within shift hours (or allow with warning)
- Handle auto-stop scenarios

#### GET `/api/tasks/timer/shift-status`
- **NEW**: Get current shift status for user
- Returns: shift info, can start timer, next shift start time, etc.

---

## 4. DTOs (Data Transfer Objects)

### 4.1 Shift Template DTOs

```typescript
// CreateShiftTemplateDto
{
  workspaceId?: number;
  shiftName: string;
  shiftCode: string;
  description?: string;
  startTime: string; // "09:00"
  endTime: string; // "17:00"
  workingDays: string; // "1,2,3,4,5" or JSON
  timezone?: string;
  breakStartTime?: string;
  breakEndTime?: string;
  isDefault?: boolean;
}

// UpdateShiftTemplateDto
{
  shiftName?: string;
  startTime?: string;
  endTime?: string;
  workingDays?: string;
  status?: string;
  // ... other fields
}

// ShiftTemplateResponseDto
{
  id: number;
  tenantId: number;
  workspaceId?: number;
  shiftName: string;
  shiftCode: string;
  startTime: string;
  endTime: string;
  workingDays: string;
  timezone: string;
  durationHours: number;
  status: string;
  // ... other fields
}
```

### 4.2 User Shift DTOs

```typescript
// CreateUserShiftDto
{
  workspaceId: number;
  userId: number;
  shiftTemplateId: number;
  startDate: string; // ISO date
  endDate?: string; // ISO date, optional
  overrideStartTime?: string;
  overrideEndTime?: string;
}

// UserShiftResponseDto
{
  id: number;
  userId: number;
  shiftTemplate: ShiftTemplateResponseDto;
  startDate: string;
  endDate?: string;
  effectiveStartTime: string; // Calculated
  effectiveEndTime: string; // Calculated
  status: string;
}
```

### 4.3 Shift Exception DTOs

```typescript
// CreateShiftExceptionDto
{
  workspaceId: number;
  userId: number;
  exceptionDate: string; // ISO date
  startTime: string;
  endTime: string;
  reason?: string;
  notes?: string;
}
```

### 4.4 Timer Response Updates

```typescript
// StartTimerResponseDto (Enhanced)
{
  // ... existing timer fields ...
  shiftInfo?: {
    shiftName: string;
    shiftStartTime: string;
    shiftEndTime: string;
    timeUntilShiftEnd: number; // minutes
  };
  warnings?: string[]; // e.g., "Timer will auto-stop at shift end"
}
```

---

## 5. Service Layer Implementation

### 5.1 ShiftService

```typescript
@Injectable()
export class ShiftService {
  // Get user's active shift for a specific date
  async getUserShiftForDate(
    tenantId: number,
    userId: number,
    workspaceId: number,
    date: Date
  ): Promise<UserShiftWithTemplate | null>
  
  // Get effective shift times (considering overrides and exceptions)
  async getEffectiveShiftTimes(
    tenantId: number,
    userId: number,
    workspaceId: number,
    date: Date
  ): Promise<EffectiveShiftTimes | null>
  
  // Check if current time is within shift hours
  async isWithinShiftHours(
    tenantId: number,
    userId: number,
    workspaceId: number,
    currentTime?: Date
  ): Promise<boolean>
  
  // Get time until shift starts/ends
  async getTimeUntilShiftBoundary(
    tenantId: number,
    userId: number,
    workspaceId: number
  ): Promise<{ untilStart: number; untilEnd: number } | null>
  
  // Validate timer can start
  async validateTimerStart(
    tenantId: number,
    userId: number,
    workspaceId: number
  ): Promise<{ valid: boolean; reason?: string; nextAvailableTime?: Date }>
}
```

### 5.2 Updated TasksService

```typescript
// In startTimer method, add shift validation:
async startTimer(...) {
  // ... existing validations ...
  
  // NEW: Check shift restrictions
  const shiftValidation = await this.shiftService.validateTimerStart(
    tenantId,
    userId,
    task.workspaceId
  );
  
  if (!shiftValidation.valid) {
    throw new ForbiddenException(shiftValidation.reason);
  }
  
  // ... continue with timer start ...
}
```

---

## 6. Frontend Implementation

### 6.1 Shift Management UI

#### Shift Templates Page
- List all shift templates
- Create/edit shift templates
- Set default shift
- Enable/disable shifts

#### User Shift Assignment Page
- Assign shifts to users
- View user's shift schedule (calendar view)
- Edit shift assignments
- Handle shift overlaps

#### Shift Exceptions Page
- Create exceptions for specific dates
- View exception calendar
- Bulk exception creation (holidays)

### 6.2 Timer UI Updates

#### Timer Start Button
- Show shift status indicator
- Disable button if outside shift hours
- Show tooltip: "Your shift starts at [TIME]"
- Show countdown to shift start

#### Timer Display
- Show shift end time countdown
- Warning when approaching shift end
- Auto-stop notification

#### Shift Status Widget
- Display current shift info in header/sidebar
- Show "Next shift starts in X hours"
- Quick access to shift schedule

### 6.3 Error Messages

```
"Your shift starts at 9:00 AM. Timer can only be started during shift hours."
"Your shift ended at 5:00 PM. Timer cannot be started outside shift hours."
"Timer will automatically stop at 5:00 PM when your shift ends."
"No active shift assigned. Please contact your administrator."
```

---

## 7. Implementation Phases

### Phase 1: Database & Models (Week 1)
- [ ] Create Prisma schema for shifts
- [ ] Run migrations
- [ ] Create DTOs
- [ ] Update existing models with relations

### Phase 2: Backend Services (Week 2)
- [ ] Implement ShiftService
- [ ] Create shift controllers
- [ ] Add shift validation to timer start
- [ ] Write unit tests

### Phase 3: API Endpoints (Week 2-3)
- [ ] Implement all shift endpoints
- [ ] Update timer endpoints
- [ ] Add validation and error handling
- [ ] API documentation

### Phase 4: Frontend - Shift Management (Week 3-4)
- [ ] Shift templates UI
- [ ] User shift assignment UI
- [ ] Shift exceptions UI
- [ ] Calendar views

### Phase 5: Frontend - Timer Integration (Week 4)
- [ ] Update timer component with shift checks
- [ ] Add shift status widget
- [ ] Error messages and notifications
- [ ] Auto-stop handling

### Phase 6: Testing & Polish (Week 5)
- [ ] Integration testing
- [ ] Edge case handling
- [ ] Performance optimization
- [ ] User documentation

---

## 8. Edge Cases & Considerations

### 8.1 Timezone Handling
- Store shift times in user's local timezone
- Convert to UTC for database storage
- Handle daylight saving time changes
- Support multiple timezones per tenant

### 8.2 Shift Overlaps
- Multiple shifts on same day
- Shift spanning midnight (e.g., 22:00 - 06:00)
- Weekend shifts
- Holiday shifts

### 8.3 No Shift Assignment
- Default behavior when user has no shift
- Admin configuration for strict vs flexible mode
- Default shift template fallback

### 8.4 Timer Running Across Shift Boundaries
- Timer started before shift end, continues after
- Auto-stop at shift end
- Resume timer at next shift start (optional)

### 8.5 Break Times
- Optional break time enforcement
- Timer during breaks (allow/block)
- Break time tracking

### 8.6 Historical Data
- Shift changes don't affect past time logs
- Audit trail for shift assignments
- Reporting with shift context

---

## 9. Configuration Options

### 9.1 Workspace-Level Settings

```typescript
interface ShiftSettings {
  enforceShiftHours: boolean; // Strict mode: block timers outside shifts
  allowFlexibleShifts: boolean; // Allow users without shifts to use timers
  autoStopAtShiftEnd: boolean; // Auto-stop timers at shift end
  enforceBreakTimes: boolean; // Block timers during break times
  defaultShiftTemplateId?: number; // Default shift for new users
  timezone: string; // Default timezone for workspace
}
```

### 9.2 Tenant-Level Settings
- Global shift templates
- Default shift policies
- Timezone preferences

---

## 10. Reporting & Analytics

### 10.1 Shift-Based Reports
- Time logged per shift
- Shift adherence (timers started/stopped on time)
- Overtime tracking (time logged outside shift)
- Break time compliance

### 10.2 User Shift Analytics
- Most active shifts
- Shift coverage
- Exception frequency
- Shift change history

---

## 11. Migration Strategy

### 11.1 Existing Users
- Assign default shift template to existing users
- Or set "Flexible" shift (no restrictions)
- Allow gradual migration

### 11.2 Existing Time Logs
- Historical time logs remain unchanged
- No shift validation for past logs
- Optional: retroactively tag logs with shift info

---

## 12. Future Enhancements

1. **Recurring Shift Patterns**
   - Weekly, bi-weekly, monthly patterns
   - Automatic shift assignment rotation

2. **Shift Swapping**
   - Users can request shift swaps
   - Approval workflow

3. **Overtime Tracking**
   - Automatic overtime detection
   - Overtime approval workflow
   - Overtime rate calculations

4. **Shift Notifications**
   - Reminders before shift starts
   - Warnings before shift ends
   - Mobile push notifications

5. **Shift Analytics Dashboard**
   - Visual shift coverage
   - Peak hours analysis
   - Resource planning

6. **Integration with Calendar**
   - Sync shifts with Google Calendar
   - Outlook integration
   - iCal export

---

## 13. Questions to Clarify

1. **Shift Enforcement Mode**
   - Strict: Block all timers outside shift hours
   - Flexible: Allow with warnings
   - Configurable per workspace?

2. **Multiple Shifts Per Day**
   - Allow users to have multiple shifts in one day?
   - How to handle overlaps?

3. **Shift Spanning Midnight**
   - Support night shifts (e.g., 22:00 - 06:00)?
   - How to calculate duration?

4. **Break Time Enforcement**
   - Block timers during breaks?
   - Or just track break time separately?

5. **No Shift Assignment**
   - Default behavior?
   - Require shift assignment before timer use?

6. **Timezone Strategy**
   - Per-user timezone?
   - Per-workspace timezone?
   - Per-shift timezone?

7. **Historical Data**
   - Should shift changes affect past time logs?
   - How to handle reporting with old shifts?

---

## 14. Technical Notes

### 14.1 Date/Time Handling
- Use ISO 8601 format for API
- Store times as strings (HH:mm) for flexibility
- Use timezone-aware date libraries (e.g., date-fns-tz, moment-timezone)
- Consider using PostgreSQL's TIME type for shift times

### 14.2 Performance Considerations
- Cache user's current shift (Redis/memory cache)
- Index on userId + date for quick lookups
- Batch shift validation for multiple users

### 14.3 Security
- Users can only view shifts in their workspace
- Only admins/managers can assign shifts
- Audit log for shift changes

---

## 15. Testing Scenarios

### 15.1 Timer Start Validation
- ✅ Start timer within shift hours
- ❌ Start timer before shift start
- ❌ Start timer after shift end
- ❌ Start timer during break (if enforced)
- ✅ Start timer with no shift (if flexible mode)

### 15.2 Shift Edge Cases
- ✅ Shift spanning midnight
- ✅ Multiple shifts per day
- ✅ Shift exceptions override
- ✅ Timezone conversions
- ✅ Daylight saving time

### 15.3 Auto-Stop Scenarios
- ✅ Timer auto-stops at shift end
- ✅ Notification sent on auto-stop
- ✅ Duration calculated correctly

---

## Summary

This planning document outlines a comprehensive shift management system with timer restrictions. The implementation will be done in phases, starting with database schema and backend services, followed by API endpoints and frontend integration.

**Key Features:**
- Flexible shift template system
- User shift assignments with date ranges
- Shift exceptions for special days
- Timer restrictions based on shift hours
- Auto-stop timers at shift end
- Timezone support
- Comprehensive reporting

**Next Steps:**
1. Review and approve this planning document
2. Clarify questions in Section 13
3. Begin Phase 1 implementation (Database & Models)
4. Set up project structure and create initial todos

---

**Document Version:** 1.0  
**Last Updated:** 2025-01-27  
**Status:** Planning Phase

