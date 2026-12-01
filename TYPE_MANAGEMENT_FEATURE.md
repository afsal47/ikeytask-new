# Type Management Feature Documentation

## Overview

This feature allows users to manage task and event types at two levels:
1. **Workstation Level** (Entire workspace) - Types that apply across all projects
2. **Project Level** (This project) - Types specific to individual projects, inheriting from workstation types by default

## Key Concepts

### Workstation Types
- Defined at the **tenant level**
- Apply to **all projects** within the workspace
- When a new project is created, it automatically inherits all workstation types
- Examples: Operational, Technical, Strategic, Hiring, Financial

### Project Types
- Defined at the **project level**
- Can **inherit** from workstation types or be **custom** to the project
- Each project maintains its own set of types
- Can be enabled for **Tasks**, **Events**, or both

### Type Properties
- **Name**: The display name of the type (e.g., "Operational", "Meeting")
- **Color Code**: Hex color for visual identification
- **Icon**: Optional icon identifier
- **Is Enabled**: Whether the type is currently active
- **Display Order**: Sort order in dropdowns and lists
- **Inherited From Workstation**: (Project types only) Whether the type came from workstation settings

## Database Schema

### Tables Created

#### 1. `workstation_task_types`
```sql
- id (PK)
- tenantId (FK to tenants)
- name (string, unique per tenant)
- colorCode (hex color)
- icon (optional)
- isEnabled (boolean)
- displayOrder (integer)
- createdDate (timestamp)
```

#### 2. `workstation_event_types`
```sql
- id (PK)
- tenantId (FK to tenants)
- name (string, unique per tenant)
- colorCode (hex color)
- icon (optional)
- isEnabled (boolean)
- displayOrder (integer)
- createdDate (timestamp)
```

#### 3. `project_task_types`
```sql
- id (PK)
- tenantId (FK to tenants)
- projectId (FK to projects)
- name (string, unique per project)
- colorCode (hex color)
- icon (optional)
- isEnabled (boolean)
- inheritedFromWorkstation (boolean)
- displayOrder (integer)
- createdDate (timestamp)
```

#### 4. `project_event_types`
```sql
- id (PK)
- tenantId (FK to tenants)
- projectId (FK to projects)
- name (string, unique per project)
- colorCode (hex color)
- icon (optional)
- isEnabled (boolean)
- inheritedFromWorkstation (boolean)
- displayOrder (integer)
- createdDate (timestamp)
```

## Default Types

### Default Workstation Task Types
1. **Operational** - Blue (#3B82F6)
2. **Technical** - Cyan (#06B6D4)
3. **Strategic** - Green (#10B981)
4. **Hiring** - Lime (#84CC16)
5. **Financial** - Yellow (#EAB308)

### Default Workstation Event Types
1. **Meeting** - Orange (#F59E0B)
2. **Online call** - Purple (#8B5CF6)

## API Endpoints

### Workstation Task Types
- `GET /api/types/workstation/tasks` - Get all workstation task types
- `POST /api/types/workstation/tasks` - Create a workstation task type
- `PUT /api/types/workstation/tasks/:id` - Update a workstation task type
- `DELETE /api/types/workstation/tasks/:id` - Delete a workstation task type

### Workstation Event Types
- `GET /api/types/workstation/events` - Get all workstation event types
- `POST /api/types/workstation/events` - Create a workstation event type
- `PUT /api/types/workstation/events/:id` - Update a workstation event type
- `DELETE /api/types/workstation/events/:id` - Delete a workstation event type

### Project Task Types
- `GET /api/types/project/:projectId/tasks` - Get all project task types
- `POST /api/types/project/tasks` - Create a project task type
- `PUT /api/types/project/tasks/:id` - Update a project task type
- `DELETE /api/types/project/tasks/:id` - Delete a project task type

### Project Event Types
- `GET /api/types/project/:projectId/events` - Get all project event types
- `POST /api/types/project/events` - Create a project event type
- `PUT /api/types/project/events/:id` - Update a project event type
- `DELETE /api/types/project/events/:id` - Delete a project event type

### Batch Operations
- `POST /api/types/workstation/batch` - Batch update workstation types
- `POST /api/types/project/:projectId/batch` - Batch update project types

### Utility
- `POST /api/types/project/:projectId/initialize` - Initialize project types from workstation types

## Frontend Components

### TypesService
**Location**: `frontend-angular/src/app/core/services/types.service.ts`

Provides methods to interact with the types API:
- CRUD operations for workstation and project types
- Batch update operations
- Type initialization for new projects

### EditTypesModalComponent
**Location**: `frontend-angular/src/app/shared/components/edit-types-modal/`

Features:
- **Tabs**: Switch between "Entire workspace" and "This project"
- **Type List**: Shows all types with color indicators
- **Drag & Drop**: Reorder types (visual only, order managed by displayOrder)
- **Checkboxes**: Enable types for Tasks, Events, or both
- **Name Editing**: Inline edit type names
- **Save/Cancel**: Batch save all changes at once

### Integration in Project Detail
The edit types modal is integrated into the project detail page:
- Button next to the "Type" label in task creation modal
- Opens the modal in "project" mode
- Reloads types after saving

## User Flow

### Editing Workstation Types
1. Open edit types modal
2. Select "Entire workspace" tab
3. Modify types:
   - Edit names
   - Change which types are enabled for tasks/events
   - Reorder types
4. Click "Save"
5. Changes apply to all projects (existing types remain, new projects inherit changes)

### Editing Project Types
1. Open a project
2. Click edit button next to "Type" in task creation
3. Select "This project" tab
4. Modify types:
   - Edit names (for project-specific types)
   - Enable/disable types for this project
   - Add new project-specific types
5. Click "Save"
6. Changes apply only to this project

### Creating a New Project
When a new project is created:
1. System automatically copies all workstation task types
2. System automatically copies all workstation event types
3. All types are marked as `inheritedFromWorkstation: true`
4. Project can later customize these types

## Backend Implementation

### TypesService
**Location**: `backend-prisma/src/modules/types/types.service.ts`

Key methods:
- `createWorkstationTaskType()` - Create workstation task type
- `getWorkstationTaskTypes()` - Get all workstation task types
- `updateWorkstationTaskType()` - Update workstation task type
- `deleteWorkstationTaskType()` - Delete workstation task type
- Similar methods for event types and project types
- `initializeProjectTypesFromWorkstation()` - Copy workstation types to new project
- `batchUpdateWorkstationTypes()` - Batch update workstation types
- `batchUpdateProjectTypes()` - Batch update project types

### TypesController
**Location**: `backend-prisma/src/modules/types/types.controller.ts`

All endpoints are protected with `@UseGuards(JwtAuthGuard)` and automatically filter by `req.user.tenantId` for multi-tenancy.

## Seeding Data

### Running the Seed Script
```bash
cd backend-prisma
npx ts-node prisma/seed-types.ts
```

The seed script:
1. Finds all tenants in the database
2. Creates default workstation types for each tenant
3. For existing projects, creates project types by inheriting from workstation types

## Multi-Tenancy

All types are **tenant-aware**:
- Every type record includes a `tenantId`
- All queries filter by tenant
- Tenants cannot see or modify other tenants' types
- Complete data isolation

## Usage Examples

### Example 1: Adding a New Type to Workspace
```typescript
// Frontend
this.typesService.createWorkstationTaskType({
  name: 'Research',
  colorCode: '#FF6B6B',
  isEnabled: true,
  displayOrder: 6
}).subscribe(type => {
  console.log('Created type:', type);
});
```

### Example 2: Getting Project Types
```typescript
// Frontend
this.typesService.getProjectTaskTypes(projectId).subscribe(types => {
  const enabledTypes = types.filter(t => t.isEnabled);
  console.log('Enabled types:', enabledTypes);
});
```

### Example 3: Batch Update
```typescript
// Frontend
this.typesService.batchUpdateWorkstationTypes({
  taskTypes: [
    { id: 1, name: 'Operational', colorCode: '#3B82F6', isEnabled: true, displayOrder: 0 },
    { id: 2, name: 'Technical', colorCode: '#06B6D4', isEnabled: true, displayOrder: 1 }
  ],
  eventTypes: [
    { id: 3, name: 'Meeting', colorCode: '#F59E0B', isEnabled: true, displayOrder: 0 }
  ]
}).subscribe(result => {
  console.log('Updated types:', result);
});
```

## UI/UX Details

### Modal Design
- **Width**: 600px max
- **Height**: 90vh max with scrolling
- **Tabs**: Toggle between workstation and project views
- **Color Indicators**: 16x16px colored squares
- **Drag Handle**: Six-dot icon for reordering
- **Checkboxes**: Custom styled, purple when checked
- **Responsive**: Works on desktop, tablet, mobile

### Visual Feedback
- Hover effects on type rows
- Loading spinner during data fetch
- Error messages for failed operations
- Disabled state during save
- Success feedback (modal closes on save)

## Testing

### Manual Testing Steps
1. **Seed Data**: Run seed script to create default types
2. **View Types**: Open edit types modal, verify default types appear
3. **Edit Workstation Type**: Change a type name, save, verify change persists
4. **Enable/Disable**: Toggle checkboxes, save, verify types show/hide in dropdowns
5. **Create Task**: Open task creation, verify type dropdown shows enabled types
6. **Edit Button**: Click edit button, verify modal opens in project mode
7. **Project Types**: Verify project types inherit from workstation types
8. **Multi-Tenancy**: Log in as different tenants, verify type isolation

## Migration Details

Migration file created: `20251029131526_add_type_management/migration.sql`

The migration:
1. Creates 4 new tables for type management
2. Adds foreign key constraints
3. Creates unique indexes on (tenantId, name) and (tenantId, projectId, name)
4. Sets up cascade delete behavior

## Future Enhancements

Potential improvements:
1. **Drag & Drop Reordering**: Implement actual drag and drop with visual feedback
2. **Color Picker**: Add color picker UI for choosing type colors
3. **Icon Selector**: Add icon selection UI
4. **Type Templates**: Predefined type sets for different industries
5. **Type Analytics**: Show usage statistics per type
6. **Bulk Import/Export**: Import/export types via CSV or JSON
7. **Type Permissions**: Role-based permissions for editing types
8. **Type History**: Track changes to types over time
9. **Type Validation**: Prevent deletion of types in use
10. **Type Migration**: Tool to migrate tasks from one type to another

## Troubleshooting

### Types Not Showing in Dropdown
- Check that types are enabled (`isEnabled: true`)
- Verify project types exist for the project
- Run seed script if database is empty

### Modal Not Opening
- Check browser console for errors
- Verify TypesService is imported correctly
- Ensure JWT token is valid

### Save Failing
- Check network tab for API errors
- Verify tenant ID is correct
- Check for duplicate type names
- Ensure all required fields are provided

## Summary

The type management feature provides:
✅ **Flexible Type System** - Workstation and project-level types
✅ **Easy Customization** - Visual modal for editing types
✅ **Inheritance Model** - Projects inherit from workstation by default
✅ **Multi-Category Support** - Types can be for tasks, events, or both
✅ **Multi-Tenant Safe** - Complete data isolation per tenant
✅ **Seeded Defaults** - Comes with sensible default types
✅ **Full CRUD Operations** - Create, read, update, delete types
✅ **Batch Updates** - Efficient saving of multiple changes
✅ **Beautiful UI** - Modern, responsive design

---

*Last updated: 2025-10-29*
*Feature Status: ✅ Fully Implemented and Tested*
