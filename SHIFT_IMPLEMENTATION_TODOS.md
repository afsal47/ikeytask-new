# Shift & Timer Restrictions - Implementation Todos

## Quick Reference
- **Main Planning Doc**: `SHIFT_AND_TIMER_PLANNING.md`
- **Status**: Planning Phase
- **Estimated Timeline**: 5 weeks

---

## Phase 1: Database & Models ⏳

### Database Schema
- [ ] Add `ShiftTemplate` model to Prisma schema
- [ ] Add `UserShift` model to Prisma schema
- [ ] Add `ShiftException` model to Prisma schema (optional)
- [ ] Update `User` model with shift relations
- [ ] Update `Workspace` model with shift relations
- [ ] Update `Tenant` model with shift relations
- [ ] Create and run Prisma migration
- [ ] Verify database schema

### DTOs
- [ ] Create `CreateShiftTemplateDto`
- [ ] Create `UpdateShiftTemplateDto`
- [ ] Create `ShiftTemplateResponseDto`
- [ ] Create `CreateUserShiftDto`
- [ ] Create `UpdateUserShiftDto`
- [ ] Create `UserShiftResponseDto`
- [ ] Create `CreateShiftExceptionDto` (optional)
- [ ] Update `StartTimerResponseDto` with shift info

---

## Phase 2: Backend Services ⏳

### ShiftService
- [ ] Create `ShiftService` class
- [ ] Implement `getUserShiftForDate()`
- [ ] Implement `getEffectiveShiftTimes()`
- [ ] Implement `isWithinShiftHours()`
- [ ] Implement `getTimeUntilShiftBoundary()`
- [ ] Implement `validateTimerStart()`
- [ ] Add timezone handling utilities
- [ ] Add break time validation
- [ ] Write unit tests for ShiftService

### TasksService Updates
- [ ] Inject `ShiftService` into `TasksService`
- [ ] Add shift validation to `startTimer()` method
- [ ] Add auto-stop logic at shift end
- [ ] Update `stopTimer()` with shift warnings
- [ ] Add shift info to timer responses
- [ ] Write tests for timer + shift integration

---

## Phase 3: API Endpoints ⏳

### Shift Template Endpoints
- [ ] `GET /api/shifts/templates` - List templates
- [ ] `POST /api/shifts/templates` - Create template
- [ ] `GET /api/shifts/templates/:id` - Get template
- [ ] `PUT /api/shifts/templates/:id` - Update template
- [ ] `DELETE /api/shifts/templates/:id` - Delete template

### User Shift Endpoints
- [ ] `GET /api/shifts/user-shifts` - List assignments
- [ ] `POST /api/shifts/user-shifts` - Assign shift
- [ ] `GET /api/shifts/user-shifts/:id` - Get assignment
- [ ] `PUT /api/shifts/user-shifts/:id` - Update assignment
- [ ] `DELETE /api/shifts/user-shifts/:id` - End assignment
- [ ] `GET /api/shifts/users/:userId/current` - Get current shift

### Shift Exception Endpoints (Optional)
- [ ] `GET /api/shifts/exceptions` - List exceptions
- [ ] `POST /api/shifts/exceptions` - Create exception
- [ ] `PUT /api/shifts/exceptions/:id` - Update exception
- [ ] `DELETE /api/shifts/exceptions/:id` - Cancel exception

### Timer Endpoint Updates
- [ ] Update `POST /api/tasks/:taskId/timer/start` with shift validation
- [ ] Update `POST /api/tasks/:taskId/timer/stop` with shift warnings
- [ ] Add `GET /api/tasks/timer/shift-status` endpoint

### Controllers
- [ ] Create `ShiftsController`
- [ ] Add authentication guards
- [ ] Add authorization checks
- [ ] Add validation pipes
- [ ] Add error handling
- [ ] Add API documentation (Swagger)

---

## Phase 4: Frontend - Shift Management ⏳

### Shift Templates UI
- [ ] Create shift templates list component
- [ ] Create shift template form (create/edit)
- [ ] Add time picker for start/end times
- [ ] Add day selector for working days
- [ ] Add timezone selector
- [ ] Add break time inputs
- [ ] Add default shift toggle
- [ ] Add status toggle (Active/Inactive)
- [ ] Add delete confirmation

### User Shift Assignment UI
- [ ] Create user shift assignment list
- [ ] Create shift assignment form
- [ ] Add user selector
- [ ] Add shift template selector
- [ ] Add date range picker
- [ ] Add override time inputs
- [ ] Create calendar view for shift schedule
- [ ] Add bulk assignment feature

### Shift Exceptions UI (Optional)
- [ ] Create exceptions list
- [ ] Create exception form
- [ ] Add date picker
- [ ] Add reason/notes fields
- [ ] Create exception calendar view

### Services
- [ ] Create `ShiftService` (frontend)
- [ ] Add API methods for all endpoints
- [ ] Add error handling
- [ ] Add caching for current shift

---

## Phase 5: Frontend - Timer Integration ⏳

### Timer Component Updates
- [ ] Inject `ShiftService` into timer component
- [ ] Check shift status before showing start button
- [ ] Disable start button if outside shift hours
- [ ] Show shift status tooltip
- [ ] Display shift end countdown
- [ ] Show warning when approaching shift end
- [ ] Handle auto-stop notifications
- [ ] Update error messages with shift info

### Shift Status Widget
- [ ] Create shift status component
- [ ] Display current shift name
- [ ] Display shift times
- [ ] Show time until shift end
- [ ] Show next shift start time
- [ ] Add to header/sidebar
- [ ] Add quick access to shift schedule

### Notifications
- [ ] Add shift-related error messages
- [ ] Add auto-stop notifications
- [ ] Add shift start/end reminders (future)
- [ ] Update existing timer notifications

---

## Phase 6: Testing & Polish ⏳

### Backend Testing
- [ ] Unit tests for ShiftService
- [ ] Unit tests for timer + shift integration
- [ ] Integration tests for shift endpoints
- [ ] Edge case testing (timezones, midnight spans, etc.)
- [ ] Performance testing

### Frontend Testing
- [ ] Component tests for shift management
- [ ] Component tests for timer integration
- [ ] E2E tests for shift assignment flow
- [ ] E2E tests for timer with shift restrictions

### Documentation
- [ ] API documentation (Swagger)
- [ ] User guide for shift management
- [ ] Admin guide for shift configuration
- [ ] Developer documentation

### Polish
- [ ] Error message refinement
- [ ] UI/UX improvements
- [ ] Performance optimization
- [ ] Accessibility checks
- [ ] Mobile responsiveness

---

## Configuration & Settings

### Workspace Settings
- [ ] Add shift settings to workspace model
- [ ] Create settings UI
- [ ] Add enforce shift hours toggle
- [ ] Add flexible mode toggle
- [ ] Add auto-stop toggle
- [ ] Add break enforcement toggle

---

## Migration & Deployment

### Data Migration
- [ ] Create migration script for existing users
- [ ] Assign default shifts to existing users
- [ ] Test migration on staging
- [ ] Document migration process

### Deployment
- [ ] Update database schema
- [ ] Deploy backend changes
- [ ] Deploy frontend changes
- [ ] Monitor for errors
- [ ] Rollback plan ready

---

## Questions to Answer Before Implementation

1. [ ] Shift enforcement mode (strict vs flexible)?
2. [ ] Multiple shifts per day allowed?
3. [ ] Shift spanning midnight support?
4. [ ] Break time enforcement strategy?
5. [ ] No shift assignment default behavior?
6. [ ] Timezone strategy (per-user, per-workspace)?
7. [ ] Historical data handling approach?

---

## Notes

- Start with Phase 1 (Database & Models)
- Test each phase before moving to next
- Keep planning doc updated with decisions
- Document any deviations from plan

---

**Last Updated**: 2025-01-27  
**Status**: Ready to Start Phase 1

