/**
 * Seed default project roles for a workspace
 * Creates 6 default project roles: Team Lead, Developer, Designer, QA, Product Owner, Scrum Master
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function seedProjectRoles(client?: PrismaClient, workspaceId?: number) {
  const db = client || prisma;
  console.log('🌱 Seeding project roles...');

  // If no workspaceId provided, find or create default workspace
  let targetWorkspaceId = workspaceId;
  if (!targetWorkspaceId) {
    const defaultWorkspace = await db.workspace.findFirst({
      where: { workspaceCode: 'WS-001' },
    });
    
    if (!defaultWorkspace) {
      console.log('⚠️ No workspace found, creating default workspace');
      const newWorkspace = await db.workspace.create({
        data: {
          workspaceCode: 'WS-001',
          workspaceName: 'Default Workspace',
          status: 'Active',
        },
      });
      targetWorkspaceId = newWorkspace.id;
    } else {
      targetWorkspaceId = defaultWorkspace.id;
    }
  }
  
  const defaultProjectRoles = [
    { name: 'Manager', description: 'Project manager responsible for overseeing the project', displayOrder: 1 },
    { name: 'HR', description: 'Human resources representative', displayOrder: 2 },
  ];

  for (const role of defaultProjectRoles) {
    await db.projectRole.upsert({
      where: {
        workspaceId_name: {
          workspaceId: targetWorkspaceId,
          name: role.name,
        },
      },
      update: {
        description: role.description,
        displayOrder: role.displayOrder,
      },
      create: {
        workspaceId: targetWorkspaceId,
        name: role.name,
        description: role.description,
        status: 'Active',
        displayOrder: role.displayOrder,
      },
    });
  }
  console.log(`✅ Seeded ${defaultProjectRoles.length} project roles for workspace ${targetWorkspaceId}`);
  console.log('✅ Project roles seeded');
}











