import { Injectable, NotFoundException, ForbiddenException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { TypesService } from '../types/types.service';

@Injectable()
export class ProjectsService {
  constructor(
    private prisma: PrismaService,
    private typesService: TypesService,
  ) {}

  /**
   * Resolve the effective workspaceId for a project, trusting a given workspaceId
   * only if the project actually belongs to it; otherwise falls back to the
   * project's own workspaceId. Throws if the project can't be found at all.
   */
  private async resolveWorkspaceIdForProject(projectId: number, workspaceId?: number): Promise<number> {
    if (workspaceId) {
      const projectWithWorkspace = await this.prisma.project.findFirst({
        where: { id: projectId, workspaceId },
        select: { workspaceId: true },
      });
      if (projectWithWorkspace?.workspaceId) {
        return projectWithWorkspace.workspaceId;
      }
    }

    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { workspaceId: true },
    });

    if (!project?.workspaceId) {
      throw new ForbiddenException('Project not found or access denied');
    }

    return project.workspaceId;
  }

  async getProjectMembers(projectId: number, workspaceId?: number) {
    const project = workspaceId
      ? await this.prisma.project.findFirst({
          where: { id: projectId, workspaceId },
          select: { id: true, workspaceId: true },
        })
      : await this.prisma.project.findUnique({
          where: { id: projectId },
          select: { id: true, workspaceId: true },
        });

    if (!project?.workspaceId) {
      throw new ForbiddenException('You do not have access to this project');
    }

    const effectiveWorkspaceId = project.workspaceId;

    return this.prisma.projectMember.findMany({
      where: {
        projectId,
        workspaceId: effectiveWorkspaceId,
        status: 'Active',
      },
      include: {
        user: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        projectRole: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
      },
      orderBy: { id: 'asc' },
    });
  }

  async updateMemberRole(projectId: number, workspaceId: number, userId: number, projectRoleId: number) {
    const effectiveWorkspaceId = await this.resolveWorkspaceIdForProject(projectId, workspaceId);

    const projectRole = await this.prisma.projectRole.findFirst({
      where: { id: projectRoleId, projectId: projectId },
    });

    if (!projectRole) {
      throw new NotFoundException('Project role not found or does not belong to this project');
    }

    const existing = await this.prisma.projectMember.findFirst({
      where: {
        projectId,
        workspaceId: effectiveWorkspaceId,
        userId,
        status: 'Active',
      },
    });

    if (!existing) {
      throw new NotFoundException('Project member not found');
    }

    return this.prisma.projectMember.update({
      where: { id: existing.id },
      data: { projectRoleId },
      include: {
        user: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        projectRole: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
      },
    });
  }

  async create(userId: number, createProjectDto: CreateProjectDto, activeWorkspaceId?: number) {
    // Determine workspaceId: use provided one, or fall back to active workspace from JWT
    let workspaceId = createProjectDto.workspaceId ?? activeWorkspaceId;

    // If no workspaceId provided, fall back to a workspace the user owns
    if (!workspaceId) {
      const owned = await this.prisma.workspace.findFirst({
        where: { ownerId: userId },
        select: { id: true },
      });
      workspaceId = owned?.id;
    }

    if (!workspaceId) {
      throw new NotFoundException('No workspace specified. Please provide a workspaceId or create a workspace first.');
    }

    // Validate workspace exists
    const workspace = await this.prisma.workspace.findFirst({
      where: {
        id: workspaceId,
      },
    });

    if (!workspace) {
      throw new NotFoundException(`Workspace with ID ${workspaceId} not found`);
    }

    // Only the workspace owner can create projects
    if (workspace.ownerId !== userId) {
      throw new ForbiddenException('Only the workspace owner can create projects');
    }

    // Create the project
    const project = await this.prisma.project.create({
      data: {        workspaceId: workspaceId,
        projectName: createProjectDto.projectName,
        description: createProjectDto.description,
        startDate: new Date(createProjectDto.startDate),
        endDate: createProjectDto.endDate ? new Date(createProjectDto.endDate) : null,
        status: createProjectDto.status || 'Active',
        createdBy: userId,
      },
      include: {
        creator: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
      },
    });

    // Ensure default project-scoped roles (Manager/Member) exist for this project
    await this.ensureDefaultProjectRolesForProject(project.id, workspaceId);

    // Automatically add the creator as a project member with Manager role
    const managerRole = await this.prisma.projectRole.findFirst({
      where: { projectId: project.id, name: 'Manager', status: 'Active' },
    });

    if (managerRole) {
      await this.prisma.projectMember.create({
        data: {
          workspaceId: workspaceId,
          projectId: project.id,
          userId: userId,
          projectRoleId: managerRole.id,
          status: 'Active',
        },
      });
    }

    // Auto-initialize this project's task/event types
    await this.typesService.initializeProjectTypesFromWorkstation(project.id);

    return project;
  }

  async findAll(workspaceId?: number) {
    return this.prisma.project.findMany({
      where: workspaceId ? { workspaceId } : {},
      include: {
        creator: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        sprints: {
          where: {
            status: {
              in: ['Planning', 'Active'],
            },
          },
          select: {
            id: true,
            sprintName: true,
            status: true,
            startDate: true,
            endDate: true,
          },
          orderBy: {
            startDate: 'desc',
          },
          take: 1, // Only get the most recent sprint
        },
        members: {
          where: {
            status: 'Active',
          },
          include: {
            user: {
              select: {
                id: true,
                userName: true,
                email: true,
              },
            },
            projectRole: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
        },
        _count: {
          select: {
            tasks: true,
            members: true,
            sprints: true,
          },
        },
      },
      orderBy: {
        createdDate: 'desc',
      },
    });
  }

  async findOne(id: number, tenantId: number, includeMembers: boolean = false) {
    const project = await this.prisma.project.findFirst({
      where: { id },
      include: {
        creator: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        members: includeMembers
          ? {
              include: {
                user: {
                  select: {
                    id: true,
                    userName: true,
                    email: true,
                  },
                },
                projectRole: {
                  select: {
                    id: true,
                    name: true,
                    description: true,
                  },
                },
              },
            }
          : false,
        _count: {
          select: {
            tasks: true,
          },
        },
      },
    });

    if (!project) {
      throw new NotFoundException(`Project with ID ${id} not found`);
    }

    return project;
  }

  async update(id: number, tenantId: number, updateProjectDto: UpdateProjectDto) {
    const project = await this.prisma.project.findFirst({
      where: { id },
    });

    if (!project) {
      throw new ForbiddenException('You do not have access to this project');
    }

    const updateData: any = { ...updateProjectDto };

    if (updateProjectDto.startDate) {
      updateData.startDate = new Date(updateProjectDto.startDate);
    }

    if (updateProjectDto.endDate) {
      updateData.endDate = new Date(updateProjectDto.endDate);
    }

    return this.prisma.project.update({
      where: { id },
      data: updateData,
    });
  }

  async remove(id: number, tenantId: number) {
    const project = await this.prisma.project.findFirst({
      where: { id },
    });

    if (!project) {
      throw new ForbiddenException('You do not have access to this project');
    }

    return this.prisma.project.delete({
      where: { id },
    });
  }

  /**
   * Hard delete a project — stricter authorization than remove(): requires the
   * caller be the workspace owner, not just hold the projects.delete permission.
   */
  async hardDelete(projectId: number, workspaceId: number, userId: number) {
    const workspace = await this.prisma.workspace.findFirst({
      where: { id: workspaceId },
      select: { id: true, ownerId: true },
    });

    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }

    if (!workspace.ownerId || workspace.ownerId !== userId) {
      throw new ForbiddenException('Only the workspace owner can delete projects');
    }

    const project = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId },
      select: { id: true },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    await this.prisma.project.delete({
      where: { id: projectId },
    });

    return { success: true };
  }

  /**
   * Add a member to a project with a specific project role
   */
  async addMember(projectId: number, workspaceId: number | undefined, userId: number, projectRoleId: number) {
    // Verify project exists (scoped to workspace if given)
    const project = workspaceId
      ? await this.prisma.project.findFirst({
          where: {
            id: projectId,
            workspaceId: workspaceId,
          },
        })
      : await this.prisma.project.findUnique({
          where: { id: projectId },
        });

    if (!project?.workspaceId) {
      throw new ForbiddenException('You do not have access to this project');
    }

    // Verify project role exists and belongs to this project
    const projectRole = await this.prisma.projectRole.findFirst({
      where: { id: projectRoleId, projectId: projectId },
    });

    if (!projectRole) {
      throw new NotFoundException('Project role not found or does not belong to this project');
    }

    // Verify user exists
    const user = await this.prisma.user.findFirst({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if user is already a member of this project (with any role)
    const existing = await this.prisma.projectMember.findFirst({
      where: {
        projectId,
        userId,
      },
    });

    if (existing) {
      // If user already exists, update their role instead of creating duplicate
      return this.prisma.projectMember.update({
        where: { id: existing.id },
        data: {
          projectRoleId,
          status: 'Active', // Reactivate if was inactive
        },
        include: {
          user: {
            select: {
              id: true,
              userName: true,
              email: true,
            },
          },
          projectRole: {
            select: {
              id: true,
              name: true,
              description: true,
            },
          },
        },
      });
    }

    return this.prisma.projectMember.create({
      data: {        workspaceId: project.workspaceId,
        projectId,
        userId,
        projectRoleId,
      },
      include: {
        user: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        projectRole: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
      },
    });
  }

  /**
   * Remove a member from a project (or remove specific role)
   */
  async removeMember(projectId: number, tenantId: number | undefined, userId: number, projectRoleId?: number) {
    // Verify project exists (scoped to tenantId/workspaceId if given)
    const project = tenantId
      ? await this.prisma.project.findFirst({ where: { id: projectId, workspaceId: tenantId } })
      : await this.prisma.project.findUnique({ where: { id: projectId } });

    if (!project?.workspaceId) {
      throw new ForbiddenException('You do not have access to this project');
    }

    const whereClause: any = {
      projectId,
      userId,
      workspaceId: project.workspaceId,
    };

    if (projectRoleId) {
      whereClause.projectRoleId = projectRoleId;
    }

    return this.prisma.projectMember.deleteMany({
      where: whereClause,
    });
  }

  /**
   * Ensure default project-scoped roles (Manager/Member) exist for a project,
   * seed their default permissions, and migrate any legacy workspace-scoped
   * role assignments on this project's members to the new project-scoped roles.
   */
  private async ensureDefaultProjectRolesForProject(projectId: number, workspaceId: number): Promise<void> {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId },
      select: { id: true },
    });

    if (!project) return;

    try {
      await this.prisma.permission.createMany({
        data: [
          { code: 'members.view', name: 'View Members', description: 'View project members list', category: 'Members' },
          { code: 'members.create', name: 'Create Members', description: 'Invite/add members to projects', category: 'Members' },
          { code: 'members.edit', name: 'Edit Members', description: 'Change member roles in projects', category: 'Members' },
          { code: 'members.delete', name: 'Delete Members', description: 'Remove members from projects', category: 'Members' },
        ],
        skipDuplicates: true,
      });
    } catch {
      // Best-effort seed — ignore failures
    }

    const assignDefaultPermissionsByCode = async (roleId: number, codes: string[]) => {
      if (!codes.length) return;

      const permissions = await this.prisma.permission.findMany({
        where: { code: { in: codes } },
        select: { id: true },
      });

      if (!permissions.length) return;

      const existing = await this.prisma.projectRolePermission.findMany({
        where: { projectRoleId: roleId },
        select: { permissionId: true },
      });

      const existingIds = new Set(existing.map((e) => e.permissionId));
      const newIds = permissions.map((p) => p.id).filter((id) => !existingIds.has(id));

      if (!newIds.length) return;

      await this.prisma.projectRolePermission.createMany({
        data: newIds.map((permissionId) => ({ projectRoleId: roleId, permissionId })),
        skipDuplicates: true,
      });
    };

    const managerDefaultPermissionCodes = [
      'members.view', 'members.create', 'members.edit', 'members.delete',
      'tasks.view', 'tasks.create', 'tasks.edit', 'tasks.delete',
      'todos.view', 'todos.create', 'todos.edit', 'todos.delete',
      'roles.view', 'roles.create', 'roles.edit', 'roles.delete',
      'settings.view', 'settings.edit',
      'reports.view',
    ];

    const memberDefaultPermissionCodes = [
      'tasks.view',
      'todos.view',
      'members.view',
    ];

    const defaults = [
      { name: 'Manager', description: 'Project manager responsible for overseeing the project', displayOrder: 1 },
      { name: 'Member', description: 'Standard project member', displayOrder: 2 },
    ];

    const roleIdByName = new Map<string, number>();

    for (const role of defaults) {
      const existing = await this.prisma.projectRole.findFirst({
        where: { projectId: projectId, name: role.name },
      });

      if (!existing) {
        const created = await this.prisma.projectRole.create({
          data: {
            projectId: projectId,
            workspaceId: null,
            name: role.name,
            description: role.description,
            status: 'Active',
            displayOrder: role.displayOrder,
          },
        });

        roleIdByName.set(created.name, created.id);

        if (created.name === 'Manager') {
          await assignDefaultPermissionsByCode(created.id, managerDefaultPermissionCodes);
        }
        if (created.name === 'Member') {
          await assignDefaultPermissionsByCode(created.id, memberDefaultPermissionCodes);
        }
      } else {
        roleIdByName.set(existing.name, existing.id);
      }
    }

    // Migrate legacy workspace-scoped role assignments to the new project-scoped roles
    const legacyMembers = await this.prisma.projectMember.findMany({
      where: { projectId: projectId },
      include: { projectRole: { select: { id: true, name: true, projectId: true } } },
    });

    for (const pm of legacyMembers) {
      const legacyRoleProjectId = pm.projectRole?.projectId ?? null;
      if (legacyRoleProjectId !== null) continue;

      const legacyName = pm.projectRole?.name;
      if (!legacyName) continue;

      const targetRoleId = roleIdByName.get(legacyName);
      if (!targetRoleId) continue;

      if (pm.projectRoleId === targetRoleId) continue;

      await this.prisma.projectMember.update({
        where: { id: pm.id },
        data: { projectRoleId: targetRoleId },
      });
    }
  }

  /**
   * Get all project roles for a project (project-scoped, not workspace-scoped).
   * Returns [] if no projectId is given, or if the project can't be resolved.
   */
  async getProjectRoles(workspaceId: number, projectId?: number | null) {
    if (projectId == null) {
      return [];
    }

    let project = workspaceId != null
      ? await this.prisma.project.findFirst({
          where: { id: projectId, workspaceId },
          select: { id: true, workspaceId: true },
        })
      : null;

    if (!project) {
      project = await this.prisma.project.findUnique({
        where: { id: projectId },
        select: { id: true, workspaceId: true },
      });
    }

    if (!project?.workspaceId) {
      return [];
    }

    const effectiveWorkspaceId = project.workspaceId;

    await this.ensureDefaultProjectRolesForProject(projectId, effectiveWorkspaceId);

    return this.prisma.projectRole.findMany({
      where: {
        status: 'Active',
        projectId: projectId,
      },
      orderBy: { displayOrder: 'asc' },
    });
  }

  /**
   * Create a new project-scoped project role
   */
  async createProjectRole(projectId: number, workspaceId: number, name: string, description?: string, displayOrder?: number) {
    const effectiveWorkspaceId = await this.resolveWorkspaceIdForProject(projectId, workspaceId);

    const project = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId: effectiveWorkspaceId },
      select: { id: true, workspaceId: true },
    });

    if (!project) {
      throw new ForbiddenException('Project not found or access denied');
    }

    // Check if role with same name already exists for this project
    const existingRole = await this.prisma.projectRole.findFirst({
      where: {
        projectId: projectId,
        name: name,
      },
    });

    if (existingRole) {
      throw new ConflictException(`Project role with name "${name}" already exists in this project`);
    }

    // Get the highest displayOrder to set the new role after existing ones
    const maxOrder = await this.prisma.projectRole.findFirst({
      where: { projectId: projectId },
      orderBy: { displayOrder: 'desc' },
      select: { displayOrder: true },
    });

    const newDisplayOrder = displayOrder ?? (maxOrder ? maxOrder.displayOrder + 1 : 100);

    return this.prisma.projectRole.create({
      data: {
        projectId: projectId,
        workspaceId: null,
        name: name,
        description: description,
        status: 'Active',
        displayOrder: newDisplayOrder,
      },
    });
  }

  /**
   * Update an existing project role
   */
  async updateProjectRole(roleId: number, projectId: number, workspaceId: number, name: string, description?: string, displayOrder?: number) {
    // Verify role exists and belongs to this project
    const role = await this.prisma.projectRole.findFirst({
      where: {
        id: roleId,
        projectId: projectId,
      },
    });

    if (!role) {
      throw new NotFoundException('Project role not found or does not belong to this project');
    }

    const effectiveWorkspaceId = await this.resolveWorkspaceIdForProject(projectId, workspaceId);

    const project = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId: effectiveWorkspaceId },
      select: { id: true },
    });

    if (!project) {
      throw new ForbiddenException('Project not found or access denied');
    }

    // Check if another role with the same name exists (excluding current role)
    if (name !== role.name) {
      const existingRole = await this.prisma.projectRole.findFirst({
        where: {
          projectId: projectId,
          name: name,
          id: { not: roleId },
        },
      });

      if (existingRole) {
        throw new ConflictException(`Project role with name "${name}" already exists in this project`);
      }
    }

    return this.prisma.projectRole.update({
      where: { id: roleId },
      data: {
        name: name,
        description: description,
        displayOrder: displayOrder ?? role.displayOrder,
      },
    });
  }

  /**
   * Delete a project role
   */
  async deleteProjectRole(roleId: number, projectId: number, workspaceId: number) {
    const effectiveWorkspaceId = await this.resolveWorkspaceIdForProject(projectId, workspaceId);

    const project = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId: effectiveWorkspaceId },
      select: { id: true },
    });

    if (!project) {
      throw new ForbiddenException('Project not found or access denied');
    }

    // Verify role exists and belongs to this project
    const role = await this.prisma.projectRole.findFirst({
      where: {
        id: roleId,
        projectId: projectId,
      },
      include: {
        members: true,
      },
    });

    if (!role) {
      throw new NotFoundException('Project role not found or does not belong to this project');
    }

    // Check if role is being used by any project members
    if (role.members && role.members.length > 0) {
      throw new BadRequestException(`Cannot delete role "${role.name}" because it is assigned to ${role.members.length} project member(s). Please reassign members first.`);
    }

    return this.prisma.projectRole.delete({
      where: { id: roleId },
    });
  }

  async assignProjectRolePermissions(roleId: number, projectId: number, workspaceId: number, permissionIds: number[]) {
    const effectiveWorkspaceId = await this.resolveWorkspaceIdForProject(projectId, workspaceId);

    const project = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId: effectiveWorkspaceId },
      select: { id: true },
    });

    if (!project) {
      throw new ForbiddenException('Project not found or access denied');
    }

    // Verify role exists and belongs to this project
    const role = await this.prisma.projectRole.findFirst({
      where: {
        id: roleId,
        projectId: projectId,
      },
    });

    if (!role) {
      throw new NotFoundException('Project role not found or does not belong to this project');
    }

    // Verify all permissions exist
    const permissions = await this.prisma.permission.findMany({
      where: {
        id: { in: permissionIds },
      },
      select: {
        id: true,
        code: true,
      },
    });

    if (permissions.length !== permissionIds.length) {
      throw new NotFoundException('One or more permissions not found');
    }

    // Only allow permission codes that are valid for project-scoped roles
    const isAllowedProjectRolePermissionCode = (code: string): boolean => {
      if (code === 'members.view' || code === 'members.create' || code === 'members.edit' || code === 'members.delete') return true;
      if (code === 'projects.view' || code === 'projects.addMembers' || code === 'projects.manage' || code === 'projects.edit' || code === 'projects.create' || code === 'projects.delete') return true;
      if (code === 'reports.view') return true;
      if (code.startsWith('roles.')) return true;
      if (code.startsWith('settings.')) return true;
      if (code.startsWith('tasks.') || code.startsWith('todos.')) {
        if (code.endsWith('.manage') || code.endsWith('.assign') || code.endsWith('.review')) return false;
        return true;
      }
      return false;
    };

    const allowedPermissionIds = permissions
      .filter((p) => isAllowedProjectRolePermissionCode(p.code))
      .map((p) => p.id);

    const disallowedPermissionCodes = permissions
      .filter((p) => !isAllowedProjectRolePermissionCode(p.code))
      .map((p) => p.code);

    if (disallowedPermissionCodes.length > 0) {
      console.warn(`[ProjectsService] Ignoring disallowed project-role permissions for roleId=${roleId}: ${disallowedPermissionCodes.join(', ')}`);
    }

    // Delete existing permissions
    await this.prisma.projectRolePermission.deleteMany({
      where: { projectRoleId: roleId },
    });

    // Assign new (allowed) permissions
    if (allowedPermissionIds.length > 0) {
      await this.prisma.projectRolePermission.createMany({
        data: allowedPermissionIds.map((permissionId) => ({
          projectRoleId: roleId,
          permissionId,
        })),
        skipDuplicates: true,
      });
    }

    // Return updated role with permissions
    return this.prisma.projectRole.findUnique({
      where: { id: roleId },
      include: {
        projectRolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });
  }

  /**
   * List of permission codes assignable to project roles (curated allow-list),
   * self-healing the core members.* permissions if missing.
   */
  async getAvailablePermissions() {
    const core = [
      { code: 'members.view', name: 'View Members', description: 'View project members list', category: 'Members' },
      { code: 'members.create', name: 'Create Members', description: 'Invite/add members to projects', category: 'Members' },
      { code: 'members.edit', name: 'Edit Members', description: 'Change member roles in projects', category: 'Members' },
      { code: 'members.delete', name: 'Delete Members', description: 'Remove members from projects', category: 'Members' },
    ];

    try {
      const existing = await this.prisma.permission.findMany({
        where: { code: { in: core.map((p) => p.code) } },
        select: { code: true },
      });
      const existingCodes = new Set(existing.map((e) => e.code));
      const missing = core.filter((p) => !existingCodes.has(p.code));
      if (missing.length) {
        await this.prisma.permission.createMany({ data: missing, skipDuplicates: true });
      }
    } catch {
      // Best-effort seed — ignore failures
    }

    return this.prisma.permission.findMany({
      where: {
        OR: [
          { code: 'members.view' },
          { code: 'members.create' },
          { code: 'members.edit' },
          { code: 'members.delete' },
          { code: 'reports.view' },
          { code: 'roles.view' },
          { code: 'roles.create' },
          { code: 'roles.edit' },
          { code: 'roles.delete' },
          { code: 'settings.view' },
          { code: 'settings.edit' },
          {
            AND: [
              { code: { startsWith: 'tasks.' } },
              { code: { notIn: ['tasks.manage', 'tasks.assign', 'tasks.review'] } },
            ],
          },
          {
            AND: [
              { code: { startsWith: 'todos.' } },
              { code: { notIn: ['todos.manage', 'todos.assign', 'todos.review'] } },
            ],
          },
        ],
      },
      orderBy: [{ category: 'asc' }, { code: 'asc' }],
    });
  }

  async getProjectRolePermissions(roleId: number, projectId: number, workspaceId: number) {
    const effectiveWorkspaceId = await this.resolveWorkspaceIdForProject(projectId, workspaceId);

    const project = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId: effectiveWorkspaceId },
      select: { id: true, workspaceId: true },
    });

    if (!project?.workspaceId) {
      throw new ForbiddenException('Project not found or access denied');
    }

    // Verify role exists and belongs to this project
    const role = await this.prisma.projectRole.findFirst({
      where: {
        id: roleId,
        projectId: projectId,
      },
      include: {
        projectRolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    if (!role) {
      throw new NotFoundException('Project role not found or does not belong to this project');
    }

    return role.projectRolePermissions.map((prp) => prp.permission);
  }

  /**
   * Legacy methods for backward compatibility (deprecated - use addMember instead)
   */
  async addTeamLead(projectId: number, workspaceId: number, teamLeadId: number) {
    // Find Team Lead project role, scoped to this project
    const teamLeadRole = await this.prisma.projectRole.findFirst({
      where: {
        projectId: projectId,
        name: 'Team Lead',
        status: 'Active',
      },
    });

    if (!teamLeadRole) {
      throw new NotFoundException('Team Lead project role not found in this project. Create the role in this project first.');
    }

    return this.addMember(projectId, workspaceId, teamLeadId, teamLeadRole.id);
  }

  async addDeveloper(projectId: number, workspaceId: number, developerId: number) {
    // Find Developer project role, scoped to this project
    const developerRole = await this.prisma.projectRole.findFirst({
      where: {
        projectId: projectId,
        name: 'Developer',
        status: 'Active',
      },
    });

    if (!developerRole) {
      throw new NotFoundException('Developer project role not found in this project. Create the role in this project first.');
    }

    return this.addMember(projectId, workspaceId, developerId, developerRole.id);
  }

  // project.service.ts

async getByWorkspace(workspaceId: number, userId?: number, tenantId?: number) {
  // First, verify workspace exists
  const workspace = await this.prisma.workspace.findUnique({
    where: { id: workspaceId },
  });

  if (!workspace) {
    throw new NotFoundException(`Workspace with ID ${workspaceId} not found`);
  }

  // If userId is provided, check if user is the workspace owner (owners have full access)
  let isAdmin = false;
  if (userId) {
    isAdmin = workspace.ownerId === userId;

    console.log(`[getByWorkspace] User ${userId}, Workspace ${workspaceId}, Tenant ${tenantId}: isAdmin=${isAdmin}`);

    if (isAdmin) {
      console.log(`[getByWorkspace] User ${userId} is Admin - returning all projects in workspace ${workspaceId}`);
    }
  } else {
    console.log(`[getByWorkspace] No userId (${userId}) or tenantId (${tenantId}) provided - returning all projects`);
  }

  // Build where clause
  const whereClause: any = { workspaceId };

  // If user is not admin, filter to only projects they are members of OR created
  if (userId && !isAdmin) {
    console.log(`[getByWorkspace] Filtering for non-admin user ${userId} in workspace ${workspaceId}`);

    // Get project IDs where user is a member AND project is in this workspace
    const userProjectMembers = await this.prisma.projectMember.findMany({
      where: {
        userId, // Filter by user
        workspaceId, // Filter by workspace
        status: 'Active',
      },
      select: {
        projectId: true,
        project: {
          select: {
            id: true,
            workspaceId: true,
          },
        },
      },
    });

    // Filter to only project members where the project is actually in this workspace
    const validProjectMembers = userProjectMembers.filter(
      pm => pm.project.workspaceId === workspaceId
    );

    const memberProjectIds = validProjectMembers.map(pm => pm.projectId);

    // Also get projects where user is the creator
    const createdProjects = await this.prisma.project.findMany({
      where: {
        workspaceId: workspaceId,
        createdBy: userId,
      },
      select: {
        id: true,
      },
    });

    const createdProjectIds = createdProjects.map(p => p.id);

    // Combine member projects and created projects
    const allProjectIds = [...new Set([...memberProjectIds, ...createdProjectIds])];

    console.log(`[getByWorkspace] User ${userId} is member of ${memberProjectIds.length} projects and created ${createdProjectIds.length} projects in workspace ${workspaceId}`);
    console.log(`[getByWorkspace] All project IDs to return:`, allProjectIds);

    // If user is not a member or creator of any projects in this workspace, return empty array
    if (allProjectIds.length === 0) {
      console.log(`[getByWorkspace] User ${userId} is not a member or creator of any projects in workspace ${workspaceId}`);
      return {
        success: true,
        data: [],
        count: 0,
        scheduled: 0,
      };
    }

    // Filter to only projects user is a member of or created
    whereClause.id = { in: allProjectIds };
    console.log(`[getByWorkspace] Final filter - projects to return:`, allProjectIds);
  } else if (isAdmin) {
    console.log(`[getByWorkspace] User ${userId} is Admin - returning all projects in workspace ${workspaceId}`);
  } else if (!userId) {
    console.log(`[getByWorkspace] No userId provided - returning all projects in workspace ${workspaceId}`);
  }

  // Return projects (empty array is valid)
  const projects = await this.prisma.project.findMany({
    where: whereClause,
    include: {
      creator: {
        select: {
          id: true,
          userName: true,
          email: true,
        },
      },
      members: {
        where: {
          status: 'Active',
        },
        include: {
          user: {
            select: {
              id: true,
              userName: true,
              email: true,
            },
          },
          projectRole: {
            select: {
              id: true,
              name: true,
              description: true,
            },
          },
        },
      },
      _count: {
        select: {
          tasks: true,
          members: true,
          sprints: true,
        },
      },
    },
    orderBy: { createdDate: 'desc' },
  });

  console.log(`[getByWorkspace] Returning ${projects.length} projects for workspace ${workspaceId}`);
  if (projects.length > 0 && userId && !isAdmin) {
    console.log(`[getByWorkspace] Project IDs returned:`, projects.map(p => p.id));
  }

  if (projects.length === 0) {
    return {
      success: true,
      data: [],
      count: 0,
      scheduled: 0,
    };
  }

  // Attach completed/scheduled task counts per project
  const projectIds = projects.map((p) => p.id);

  const completedTaskCounts = await this.prisma.task.groupBy({
    by: ['projectId'],
    where: {
      workspaceId,
      status: 'Done',
      projectId: { in: projectIds },
    },
    _count: {
      _all: true,
    },
  });

  const completedMap = new Map<number, number>();
  completedTaskCounts.forEach((row) => {
    completedMap.set(row.projectId, row._count._all);
  });

  const scheduledTaskCounts = await this.prisma.task.groupBy({
    by: ['projectId'],
    where: {
      workspaceId,
      status: 'Scheduled',
      projectId: { in: projectIds },
    },
    _count: {
      _all: true,
    },
  });

  const scheduledMap = new Map<number, number>();
  let totalScheduled = 0;
  scheduledTaskCounts.forEach((row) => {
    scheduledMap.set(row.projectId, row._count._all);
    totalScheduled += row._count._all;
  });

  const projectsWithCounts = projects.map((project) => ({
    ...project,
    _count: {
      ...project._count,
      completed: completedMap.get(project.id) ?? 0,
      scheduled: scheduledMap.get(project.id) ?? 0,
    },
  }));

  return {
    success: true,
    data: projectsWithCounts,
    count: projectsWithCounts.length,
    scheduled: totalScheduled,
  };
}
}
