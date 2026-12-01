/* TEMPORARILY DISABLED DUE TO TENANT MODEL REMOVAL
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedTypes() {
  console.log('🌱 Seeding default types...');

  // Get all tenants
  const tenants = await // prisma.tenant. // REMOVED - findMany();

  if (tenants.length === 0) {
    console.log('⚠️  No tenants found. Please create a tenant first.');
    return;
  }

  // Default workstation task types (from the image)
  const defaultTaskTypes = [
    { name: 'Operational', colorCode: '#3B82F6', displayOrder: 1 }, // Blue
    { name: 'Technical', colorCode: '#06B6D4', displayOrder: 2 },   // Cyan
    { name: 'Strategic', colorCode: '#10B981', displayOrder: 3 },   // Green
    { name: 'Hiring', colorCode: '#84CC16', displayOrder: 4 },      // Lime
    { name: 'Financial', colorCode: '#EAB308', displayOrder: 5 },   // Yellow
  ];

  // Default workstation event types (from the image)
  const defaultEventTypes = [
    { name: 'Meeting', colorCode: '#F59E0B', displayOrder: 1 },     // Orange
    { name: 'Online call', colorCode: '#8B5CF6', displayOrder: 2 }, // Purple
  ];

  // Seed types for each tenant
  for (const tenant of tenants) {
    console.log(`\n📦 Seeding types for tenant: ${tenant.tenantName} (ID: ${tenant.id})`);

    // Get all workspaces for this tenant
    const workspaces = await prisma.workspace.findMany({
      where: {     });

    if (workspaces.length === 0) {
      console.log('  ⚠️  No workspaces found for this tenant. Skipping...');
      continue;
    }

    // Seed types for each workspace
    for (const workspace of workspaces) {
      console.log(`  🏢 Seeding types for workspace: ${workspace.workspaceName} (ID: ${workspace.id})`);

      // Seed workstation task types
      for (const type of defaultTaskTypes) {
        const existing = await prisma.workstationTaskType.findUnique({
          where: {
            workspaceId_name: {
                            workspaceId: workspace.id,
              name: type.name,
            },
          },
        });

        if (!existing) {
          await prisma.workstationTaskType.create({
            data: {
                            workspaceId: workspace.id,
              name: type.name,
              colorCode: type.colorCode,
              isEnabled: true,
              displayOrder: type.displayOrder,
            },
          });
          console.log(`    ✅ Created workstation task type: ${type.name}`);
        } else {
          console.log(`    ⏭️  Workstation task type already exists: ${type.name}`);
        }
      }

      // Seed workstation event types
      for (const type of defaultEventTypes) {
        const existing = await prisma.workstationEventType.findUnique({
          where: {
            workspaceId_name: {
                            workspaceId: workspace.id,
              name: type.name,
            },
          },
        });

        if (!existing) {
          await prisma.workstationEventType.create({
            data: {
                            workspaceId: workspace.id,
              name: type.name,
              colorCode: type.colorCode,
              isEnabled: true,
              displayOrder: type.displayOrder,
            },
          });
          console.log(`    ✅ Created workstation event type: ${type.name}`);
        } else {
          console.log(`    ⏭️  Workstation event type already exists: ${type.name}`);
        }
      }
    }

    // Initialize project types for existing projects
    const projects = await prisma.project.findMany({
      where: {     });

    console.log(`\n  📁 Initializing types for ${projects.length} existing project(s)...`);

    for (const project of projects) {
      // Get workstation types for the project's workspace
      const workstationTaskTypes = await prisma.workstationTaskType.findMany({
        where: { 
                    workspaceId: project.workspaceId,
        },
        orderBy: { displayOrder: 'asc' },
      });

      const workstationEventTypes = await prisma.workstationEventType.findMany({
        where: { 
                    workspaceId: project.workspaceId,
        },
        orderBy: { displayOrder: 'asc' },
      });

      // Create project task types from workstation types
      for (const type of workstationTaskTypes) {
        const existing = await prisma.projectTaskType.findUnique({
          where: {
            workspaceId_projectId_name: {
                            workspaceId: project.workspaceId,
              projectId: project.id,
              name: type.name,
            },
          },
        });

        if (!existing) {
          await prisma.projectTaskType.create({
            data: {
                            workspaceId: project.workspaceId,
              projectId: project.id,
              name: type.name,
              colorCode: type.colorCode,
              icon: type.icon,
              isEnabled: type.isEnabled,
              inheritedFromWorkstation: true,
              displayOrder: type.displayOrder,
            },
          });
          console.log(`    ✅ Created project task type: ${type.name} for project ${project.projectName}`);
        }
      }

      // Create project event types from workstation types
      for (const type of workstationEventTypes) {
        const existing = await prisma.projectEventType.findUnique({
          where: {
            workspaceId_projectId_name: {
                            workspaceId: project.workspaceId,
              projectId: project.id,
              name: type.name,
            },
          },
        });

        if (!existing) {
          await prisma.projectEventType.create({
            data: {
                            workspaceId: project.workspaceId,
              projectId: project.id,
              name: type.name,
              colorCode: type.colorCode,
              icon: type.icon,
              isEnabled: type.isEnabled,
              inheritedFromWorkstation: true,
              displayOrder: type.displayOrder,
            },
          });
          console.log(`    ✅ Created project event type: ${type.name} for project ${project.projectName}`);
        }
      }
    }
  }

  console.log('\n✅ Seeding completed!');
}

seedTypes()
  .catch((e) => {
    console.error('❌ Error seeding types:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

*/