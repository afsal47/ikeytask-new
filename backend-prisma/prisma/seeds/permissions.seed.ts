// RECOVERY: ported from Server's compiled dist/prisma/seeds/permissions.seed.js (52 permissions).
// Comments could not be verified against Server (its build strips them); they are kept from Old.
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Permissions organized by category
 */
export const PERMISSIONS = [
  // Projects
  { code: 'projects.view', name: 'View Projects', description: 'View project list and details', category: 'Projects' },
  { code: 'projects.create', name: 'Create Projects', description: 'Create new projects', category: 'Projects' },
  { code: 'projects.edit', name: 'Edit Projects', description: 'Edit existing projects', category: 'Projects' },
  { code: 'projects.delete', name: 'Delete Projects', description: 'Delete projects', category: 'Projects' },
  { code: 'projects.addMembers', name: 'Add Project Members', description: 'Add members to projects', category: 'Projects' },
  { code: 'projects.manage', name: 'Manage Projects', description: 'Full project management access', category: 'Projects' },

  // Members
  { code: 'members.view', name: 'View Members', description: 'View project members list', category: 'Members' },
  { code: 'members.create', name: 'Create Members', description: 'Invite/add members to projects', category: 'Members' },
  { code: 'members.edit', name: 'Edit Members', description: 'Change member roles in projects', category: 'Members' },
  { code: 'members.delete', name: 'Delete Members', description: 'Remove members from projects', category: 'Members' },

  // Tasks
  { code: 'tasks.view', name: 'View Tasks', description: 'View task list and details', category: 'Tasks' },
  { code: 'tasks.create', name: 'Create Tasks', description: 'Create new tasks', category: 'Tasks' },
  { code: 'tasks.edit', name: 'Edit Tasks', description: 'Edit existing tasks', category: 'Tasks' },
  { code: 'tasks.delete', name: 'Delete Tasks', description: 'Delete tasks', category: 'Tasks' },
  { code: 'tasks.assign', name: 'Assign Tasks', description: 'Assign tasks to users', category: 'Tasks' },
  { code: 'tasks.review', name: 'Review Tasks', description: 'Review and approve tasks', category: 'Tasks' },
  { code: 'tasks.manage', name: 'Manage Tasks', description: 'Full task management access', category: 'Tasks' },

  // Todos
  { code: 'todos.view', name: 'View Todos', description: 'View todo list and details', category: 'Todos' },
  { code: 'todos.create', name: 'Create Todos', description: 'Create new todos', category: 'Todos' },
  { code: 'todos.edit', name: 'Edit Todos', description: 'Edit existing todos', category: 'Todos' },
  { code: 'todos.delete', name: 'Delete Todos', description: 'Delete todos', category: 'Todos' },

  // Sprints
  { code: 'sprints.view', name: 'View Sprints', description: 'View sprint list and details', category: 'Sprints' },
  { code: 'sprints.create', name: 'Create Sprints', description: 'Create new sprints', category: 'Sprints' },
  { code: 'sprints.edit', name: 'Edit Sprints', description: 'Edit existing sprints', category: 'Sprints' },
  { code: 'sprints.delete', name: 'Delete Sprints', description: 'Delete sprints', category: 'Sprints' },
  { code: 'sprints.manage', name: 'Manage Sprints', description: 'Full sprint management access', category: 'Sprints' },

  // Users
  { code: 'users.view', name: 'View Users', description: 'View user list and details', category: 'Users' },
  { code: 'users.create', name: 'Create Users', description: 'Create new users', category: 'Users' },
  { code: 'users.edit', name: 'Edit Users', description: 'Edit existing users', category: 'Users' },
  { code: 'users.delete', name: 'Delete Users', description: 'Delete users', category: 'Users' },
  { code: 'users.manage', name: 'Manage Users', description: 'Full user management access', category: 'Users' },

  // Roles
  { code: 'roles.view', name: 'View Roles', description: 'View role list and details', category: 'Roles' },
  { code: 'roles.create', name: 'Create Roles', description: 'Create new roles', category: 'Roles' },
  { code: 'roles.edit', name: 'Edit Roles', description: 'Edit existing roles', category: 'Roles' },
  { code: 'roles.delete', name: 'Delete Roles', description: 'Delete roles', category: 'Roles' },
  { code: 'roles.manage', name: 'Manage Roles', description: 'Full role management access', category: 'Roles' },
  { code: 'roles.assign', name: 'Assign Roles', description: 'Assign roles to users', category: 'Roles' },

  // Workspaces
  { code: 'workspaces.view', name: 'View Workspaces', description: 'View workspace list and details', category: 'Workspaces' },
  { code: 'workspaces.create', name: 'Create Workspaces', description: 'Create new workspaces', category: 'Workspaces' },
  { code: 'workspaces.edit', name: 'Edit Workspaces', description: 'Edit existing workspaces', category: 'Workspaces' },
  { code: 'workspaces.delete', name: 'Delete Workspaces', description: 'Delete workspaces', category: 'Workspaces' },
  { code: 'workspaces.manage', name: 'Manage Workspaces', description: 'Full workspace management access', category: 'Workspaces' },

  // Time Tracking
  { code: 'time.view', name: 'View Time Logs', description: 'View time tracking logs', category: 'Time Tracking' },
  { code: 'time.create', name: 'Create Time Logs', description: 'Create time tracking entries', category: 'Time Tracking' },
  { code: 'time.edit', name: 'Edit Time Logs', description: 'Edit time tracking entries', category: 'Time Tracking' },
  { code: 'time.delete', name: 'Delete Time Logs', description: 'Delete time tracking entries', category: 'Time Tracking' },
  { code: 'time.manage', name: 'Manage Time Logs', description: 'Full time tracking management access', category: 'Time Tracking' },

  // Reports
  { code: 'reports.view', name: 'View Reports', description: 'View system reports', category: 'Reports' },
  { code: 'reports.export', name: 'Export Reports', description: 'Export reports to files', category: 'Reports' },

  // Settings
  { code: 'settings.view', name: 'View Settings', description: 'View system settings', category: 'Settings' },
  { code: 'settings.edit', name: 'Edit Settings', description: 'Edit system settings', category: 'Settings' },
  { code: 'settings.manage', name: 'Manage Settings', description: 'Full settings management access', category: 'Settings' },
];

/**
 * Seed permissions into the database
 */
export async function seedPermissions(client?: PrismaClient) {
  const db = client || prisma;
  console.log('🌱 Seeding permissions...');

  for (const permission of PERMISSIONS) {
    await db.permission.upsert({
      where: { code: permission.code },
      update: {
        name: permission.name,
        description: permission.description,
        category: permission.category,
      },
      create: {
        code: permission.code,
        name: permission.name,
        description: permission.description,
        category: permission.category,
      },
    });
  }

  console.log(`✅ Seeded ${PERMISSIONS.length} permissions`);
}

/**
 * Standalone execution
 */
if (require.main === module) {
  seedPermissions()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}


