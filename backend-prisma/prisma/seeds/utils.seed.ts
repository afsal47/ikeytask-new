/* DISABLED FOR NOW - Requires tenant removal fixes */
/**
 * Seed Utilities
 * Common helper functions for seeding operations
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Generate a unique task code for a workspace
 */
export async function generateTaskCode(workspaceId?: number): Promise<string> {
  const where = workspaceId ? { workspaceId } : {};
  const count = await prisma.task.count({ where });
  
  const codeNumber = (count + 1).toString().padStart(3, '0');
  return `T-${codeNumber}`;
}

/**
 * Generate random date within range
 */
export function randomDate(start: Date, end: Date): Date {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

/**
 * Generate random number within range
 */
export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Select random item from array
 */
export function randomChoice<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

/**
 * Select multiple random items from array
 */
export function randomChoices<T>(array: T[], count: number): T[] {
  const shuffled = [...array].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

/**
 * Clean all data (for testing/reset)
 * WARNING: This will delete ALL data!
 */
export async function cleanDatabase() {
  console.log('⚠️  Cleaning database...');
  
  // Delete in correct order to respect foreign key constraints
  await prisma.taskComment.deleteMany();
  await prisma.taskHistory.deleteMany();
  await prisma.taskReview.deleteMany();
  await prisma.taskBlocker.deleteMany();
  await prisma.taskAttachment.deleteMany();
  await prisma.subtask.deleteMany();
  await prisma.timeLog.deleteMany();
  await prisma.sprintTask.deleteMany();
  await prisma.sprint.deleteMany();
  await prisma.task.deleteMany();
  await prisma.projectTaskType.deleteMany();
  await prisma.projectEventType.deleteMany();
  await prisma.projectMember.deleteMany();
  await prisma.projectRole.deleteMany();
  await prisma.project.deleteMany();
  await prisma.workstationTaskType.deleteMany();
  await prisma.workstationEventType.deleteMany();
  await prisma.user.deleteMany();
    
  console.log('✅ Database cleaned');
}

/**
 * Reset database and run fresh seed
 */
export async function resetDatabase() {
  await cleanDatabase();
  console.log('🔄 Database reset complete');
}

/**
 * Check if database is already seeded
 */
export async function isDatabaseSeeded(): Promise<boolean> {
  const workspaceCount = await prisma.workspace.count();
  return workspaceCount > 0;
}

/**
 * Get or create workspace (replaces tenant concept)
 */
export async function ensureWorkspace(code: string, name: string) {
  return await prisma.workspace.upsert({
    where: { workspaceCode: code },
    update: {
      workspaceName: name,
    },
    create: {
      workspaceCode: code,
      workspaceName: name,
      status: 'Active',
      subscriptionTier: 'Pro',
    },
  });
}

/**
 * Batch create with error handling
 */
export async function batchCreate<T>(
  items: T[],
  createFn: (item: T) => Promise<any>,
  itemName: string
) {
  console.log(`Creating ${items.length} ${itemName}...`);
  const results = [];
  let successCount = 0;
  let errorCount = 0;
  
  for (const item of items) {
    try {
      const result = await createFn(item);
      results.push(result);
      successCount++;
    } catch (error) {
      errorCount++;
      console.error(`Failed to create ${itemName}:`, error);
    }
  }
  
  console.log(`✅ Created ${successCount} ${itemName}`);
  if (errorCount > 0) {
    console.log(`⚠️  Failed to create ${errorCount} ${itemName}`);
  }
  
  return results;
}

/**
 * Progress logger for long operations
 */
export class ProgressLogger {
  private current = 0;
  private lastLogTime = Date.now();
  
  constructor(
    private total: number,
    private itemName: string,
    private logInterval = 1000 // Log every second
  ) {}
  
  increment() {
    this.current++;
    const now = Date.now();
    
    if (now - this.lastLogTime > this.logInterval || this.current === this.total) {
      const percentage = Math.round((this.current / this.total) * 100);
      console.log(`  ${this.itemName}: ${this.current}/${this.total} (${percentage}%)`);
      this.lastLogTime = now;
    }
  }
  
  complete() {
    console.log(`✅ Completed ${this.total} ${this.itemName}`);
  }
}