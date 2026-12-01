# Database Migration: Add Task Code Field

## Overview
This migration adds a unique `taskCode` field to the `tasks` table to provide each task with a human-readable identifier like `TASK-001`, `TASK-002`, etc.

## Migration Steps

### Step 1: Run Prisma Migration

```bash
cd backend-prisma
npx prisma migrate dev --name add_task_code
```

This will:
1. Generate a new migration file
2. Update the database schema
3. Add the `taskCode` column to the `tasks` table

### Step 2: Handle Existing Tasks

If you have existing tasks in the database, you need to generate codes for them:

```typescript
// scripts/add-task-codes.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function addTaskCodesToExistingTasks() {
  console.log('Starting task code generation...');
  
  // Get all tasks without task codes
  const tasks = await prisma.task.findMany({
    where: {
      OR: [
        { taskCode: null },
        { taskCode: '' }
      ]
    },
    orderBy: { id: 'asc' }
  });
  
  console.log(`Found ${tasks.length} tasks without codes`);
  
  // Generate and assign codes
  for (let i = 0; i < tasks.length; i++) {
    const taskCode = `TASK-${String(i + 1).padStart(3, '0')}`;
    
    await prisma.task.update({
      where: { id: tasks[i].id },
      data: { taskCode }
    });
    
    console.log(`✓ Task ${tasks[i].id}: ${taskCode}`);
  }
  
  console.log('✅ Task code generation complete!');
}

addTaskCodesToExistingTasks()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

**Run the script**:
```bash
npx ts-node scripts/add-task-codes.ts
```

### Step 3: Update Task Creation Service

Update your task creation logic to automatically generate task codes:

```typescript
// services/task.service.ts or controllers/task.controller.ts

async function generateTaskCode(): Promise<string> {
  // Get the last task to determine next number
  const lastTask = await prisma.task.findFirst({
    orderBy: { id: 'desc' },
    select: { id: true }
  });
  
  const nextNumber = lastTask ? lastTask.id + 1 : 1;
  const taskCode = `TASK-${String(nextNumber).padStart(3, '0')}`;
  
  // Check if code already exists (race condition handling)
  const existingTask = await prisma.task.findUnique({
    where: { taskCode }
  });
  
  if (existingTask) {
    // If exists, recursively try next number
    return generateNextAvailableTaskCode(nextNumber + 1);
  }
  
  return taskCode;
}

async function generateNextAvailableTaskCode(startFrom: number): Promise<string> {
  const taskCode = `TASK-${String(startFrom).padStart(3, '0')}`;
  
  const existingTask = await prisma.task.findUnique({
    where: { taskCode }
  });
  
  if (existingTask) {
    return generateNextAvailableTaskCode(startFrom + 1);
  }
  
  return taskCode;
}

// Update your create task function
async function createTask(data: CreateTaskDto) {
  // Generate unique task code
  const taskCode = await generateTaskCode();
  
  // Create task with code
  const task = await prisma.task.create({
    data: {
      ...data,
      taskCode
    },
    include: {
      assignee: true,
      creator: true,
      project: true
    }
  });
  
  return task;
}
```

### Alternative: Use Database Trigger (PostgreSQL)

If using PostgreSQL, you can use a trigger to auto-generate codes:

```sql
-- Create a sequence for task codes
CREATE SEQUENCE task_code_seq START 1;

-- Create a function to generate task codes
CREATE OR REPLACE FUNCTION generate_task_code()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.taskCode IS NULL OR NEW.taskCode = '' THEN
    NEW.taskCode := 'TASK-' || LPAD(nextval('task_code_seq')::TEXT, 3, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
CREATE TRIGGER set_task_code
BEFORE INSERT ON tasks
FOR EACH ROW
EXECUTE FUNCTION generate_task_code();
```

## Expected Migration File

After running `npx prisma migrate dev`, you should see a file like:

```sql
-- migrations/[timestamp]_add_task_code/migration.sql

-- AlterTable
ALTER TABLE "tasks" ADD COLUMN "taskCode" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "tasks_taskCode_key" ON "tasks"("taskCode");
```

## Validation

After migration, verify:

1. **Check Schema**:
```sql
-- SQLite
PRAGMA table_info(tasks);

-- PostgreSQL
\d tasks

-- MySQL
DESCRIBE tasks;
```

2. **Test Task Creation**:
```typescript
const newTask = await prisma.task.create({
  data: {
    tenantId: 1,
    projectId: 1,
    taskCode: 'TASK-001', // Or let auto-generation handle it
    taskTitle: 'Test Task',
    taskType: 'Feature',
    priority: 'High',
    status: 'Backlog',
    assignedTo: 1,
    assignedBy: 1
  }
});

console.log('Created task:', newTask.taskCode);
```

3. **Verify Uniqueness**:
```typescript
// This should throw an error
try {
  await prisma.task.create({
    data: {
      // ... other fields
      taskCode: 'TASK-001' // Duplicate
    }
  });
} catch (error) {
  console.log('✓ Unique constraint working:', error.code); // P2002
}
```

## Rollback (If Needed)

If you need to rollback:

```bash
npx prisma migrate rollback
```

Or manually:

```sql
-- Remove the unique index
DROP INDEX "tasks_taskCode_key";

-- Remove the column
ALTER TABLE "tasks" DROP COLUMN "taskCode";
```

## Production Deployment

### Pre-deployment:
1. ✅ Test migration in development
2. ✅ Backup production database
3. ✅ Test task code generation script
4. ✅ Ensure no duplicate codes exist

### During deployment:
1. Run migration: `npx prisma migrate deploy`
2. Run task code generation script (if existing tasks)
3. Test task creation
4. Monitor for errors

### Post-deployment:
1. Verify all tasks have codes
2. Test task creation in production
3. Monitor application logs
4. Test notifications display codes correctly

## Troubleshooting

### Issue: Migration fails with "column already exists"
**Solution**: Drop the column first:
```sql
ALTER TABLE tasks DROP COLUMN IF EXISTS taskCode;
```

### Issue: Duplicate task codes
**Solution**: Run cleanup script:
```typescript
async function fixDuplicateTaskCodes() {
  const tasks = await prisma.task.findMany({
    orderBy: { id: 'asc' }
  });
  
  for (let i = 0; i < tasks.length; i++) {
    const newCode = `TASK-${String(i + 1).padStart(3, '0')}`;
    await prisma.task.update({
      where: { id: tasks[i].id },
      data: { taskCode: newCode }
    });
  }
}
```

### Issue: Task code generation is slow
**Solution**: Use batching:
```typescript
async function batchGenerateTaskCodes() {
  const batchSize = 100;
  let skip = 0;
  
  while (true) {
    const tasks = await prisma.task.findMany({
      where: { taskCode: null },
      take: batchSize,
      skip: skip
    });
    
    if (tasks.length === 0) break;
    
    const updates = tasks.map((task, index) => {
      const code = `TASK-${String(skip + index + 1).padStart(3, '0')}`;
      return prisma.task.update({
        where: { id: task.id },
        data: { taskCode: code }
      });
    });
    
    await Promise.all(updates);
    skip += batchSize;
  }
}
```

## Summary

✅ **Schema Updated**: Added `taskCode` field with unique constraint  
✅ **Migration Created**: Ready to deploy  
✅ **Frontend Ready**: UI displays task codes  
✅ **Notifications Enhanced**: Shows task names with codes  
⏳ **Backend Needed**: Implement task code generation logic

---

**Next Steps**:
1. Run the migration
2. Implement task code generation in backend
3. Test task creation
4. Deploy to production
