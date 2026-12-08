/**
 * Seed default project roles for every project in a workspace
 * Creates 2 default project-scoped roles per project: Manager, Member
 *
 * RECOVERY: ported from Server's compiled dist/prisma/seeds/project-roles.seed.js.
 * Comments could not be verified against Server (its build strips them).
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function seedProjectRoles(client?: PrismaClient, workspaceId?: number) {
  const db = client || prisma;
  console.log('🌱 Seeding project roles (project-scoped)...');

  // If no workspaceId provided, use the default workspace; skip if there is none
  let targetWorkspaceId = workspaceId;
  if (!targetWorkspaceId) {
    const defaultWorkspace = await db.workspace.findFirst({
      where: { workspaceCode: 'WS-001' },
    });

    if (!defaultWorkspace) {
      console.log('⚠️ No workspace found, skipping project roles seed');
      return;
    }
    targetWorkspaceId = defaultWorkspace.id;
  }

  const projects = await db.project.findMany({
    where: { workspaceId: targetWorkspaceId },
    select: { id: true, workspaceId: true },
  });

  const defaultProjectRoles = [
    { name: 'Manager', description: 'Project manager responsible for overseeing the project', displayOrder: 1 },
    { name: 'Member', description: 'Standard project member', displayOrder: 2 },
  ];

  // KNOWN GAP (matches Server behavior, not a recovery bug): roles created here get no
  // permissions. ProjectsService.ensureDefaultProjectRolesForProject assigns the defaults only
  // to roles it creates itself, so a role seeded here first stays without permissions until
  // someone edits it. Old seeded workspace-level roles (Manager, HR) instead, also without
  // permissions. Preserved to match production; flagged for a deliberate fix decision later.
  for (const project of projects) {
    for (const role of defaultProjectRoles) {
      const existing = await db.projectRole.findFirst({
        where: { projectId: project.id, name: role.name },
      });

      if (!existing) {
        await db.projectRole.create({
          data: {
            projectId: project.id,
            workspaceId: null,
            name: role.name,
            description: role.description,
            status: 'Active',
            displayOrder: role.displayOrder,
          },
        });
      }
    }
  }

  console.log(`✅ Seeded project roles for ${projects.length} project(s) in workspace ${targetWorkspaceId}`);
}
