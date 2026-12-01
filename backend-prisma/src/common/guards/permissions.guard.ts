import { Injectable, CanActivate, ExecutionContext, ForbiddenException, Logger } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../core/prisma/prisma.service';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';

// NOTE: this guard reads/writes request.effectivePermissions in several branches below.
// The source(s) that consume request.effectivePermissions downstream live outside common/
// and have not been verified yet as part of this recovery pass.
@Injectable()
export class PermissionsGuard implements CanActivate {
  private readonly logger = new Logger(PermissionsGuard.name);

  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
        PERMISSIONS_KEY,
        [context.getHandler(), context.getClass()],
      );

      if (!requiredPermissions || requiredPermissions.length === 0) {
        return true; // No permissions required
      }

      const request = context.switchToHttp().getRequest();
      const user = request.user;

      if (!user || !user.id) {
        throw new ForbiddenException('User not authenticated');
      }

      // Resolve request path without query string, used for project/shift route detection
      const path: string = request.path || request.url || request.originalUrl || ''; // type inferred from usage
      const pathOnly: string = typeof path === 'string' ? path.split('?')[0] : ''; // type inferred from usage
      const isProjectScopedPath: boolean = /\/projects\/\d+(\/|$)/.test(pathOnly); // type inferred from usage

      // Extract projectId: prefer explicit params.projectId on project-scoped paths,
      // otherwise fall back to params.id / params.projectId / body / query
      let projectId: string | number | null | undefined = isProjectScopedPath && request.params?.projectId != null // type inferred from usage
        ? request.params.projectId
        : request.params?.id || request.params?.projectId || request.body?.projectId || request.query?.projectId;

      if (isProjectScopedPath && (projectId == null || projectId === '') && pathOnly) {
        const match = pathOnly.match(/\/projects\/(\d+)(?:\/|$)/);
        if (match) {
          projectId = match[1];
        }
      }

      const projectIdNum: number | null = projectId != null && projectId !== '' ? parseInt(String(projectId), 10) : null; // type inferred from usage
      const isShiftRoute: boolean = typeof pathOnly === 'string' && pathOnly.includes('/shifts'); // type inferred from usage

      // Try to get permissions from JWT first (faster, no DB query) - skipped for project/shift routes
      if (!projectIdNum && !isShiftRoute && user.roleDetails && user.roleDetails.permissions) {
        const userPermissions = user.roleDetails.permissions || [];
        const hasAllPermissions = requiredPermissions.every((permission) =>
          userPermissions.includes(permission),
        );
        if (hasAllPermissions) {
          return true;
        }
      }

      // Resolve workspaceId: query -> body -> params.workspaceId -> params.id + /workspaces/:id/ path -> request/user fallback -> via project
      let workspaceId: number | null = null; // type inferred from usage + schema

      if (request.query?.workspaceId) {
        const queryWorkspaceId = parseInt(request.query.workspaceId, 10);
        if (!isNaN(queryWorkspaceId)) {
          workspaceId = queryWorkspaceId;
        }
      }

      if (!workspaceId && request.body?.workspaceId) {
        const bodyWorkspaceId = parseInt(request.body.workspaceId, 10);
        if (!isNaN(bodyWorkspaceId)) {
          workspaceId = bodyWorkspaceId;
        }
      }

      if (!workspaceId && request.params?.workspaceId) {
        const paramWorkspaceId = parseInt(request.params.workspaceId, 10);
        if (!isNaN(paramWorkspaceId)) {
          workspaceId = paramWorkspaceId;
        }
      }

      if (!workspaceId && request.params?.id) {
        const idPath = request.path || request.url || '';
        if (typeof idPath === 'string' && idPath.includes('/workspaces/')) {
          const match = idPath.match(/\/workspaces\/(\d+)(?:\/|$)/);
          if (match) {
            const n = parseInt(match[1], 10);
            if (!isNaN(n)) {
              workspaceId = n;
            }
          }
        }
      }

      if (!workspaceId) {
        workspaceId = request.workspaceId || user.workspaceId;
      }

      if (!workspaceId && projectIdNum) {
        try {
          const project = await this.prisma.project.findUnique({
            where: { id: projectIdNum },
            select: { workspaceId: true },
          });
          if (project?.workspaceId) {
            workspaceId = project.workspaceId;
            this.logger.debug(`Resolved workspaceId ${workspaceId} from project ${projectIdNum}`);
          }
        } catch (e) {
          this.logger.warn(`Could not resolve workspaceId for project ${projectIdNum}:`, e);
        }
      }

      // Check if user is workspace owner (owners have full access)
      if (workspaceId) {
        try {
          const workspace = await this.prisma.workspace.findUnique({
            where: { id: workspaceId },
            select: { ownerId: true },
          });

          if (workspace?.ownerId === user.id) {
            this.logger.debug(`User ${user.id} is workspace owner - granting full access`);

            // Owner grant: stash effective permissions on the request (all known permission
            // codes plus a hardcoded fallback set) for downstream consumers.
            const fallbackPermissions = [
              'members.view', 'members.create', 'members.edit', 'members.delete',
              'tasks.view', 'tasks.create', 'tasks.edit', 'tasks.delete',
              'todos.view', 'todos.create', 'todos.edit', 'todos.delete',
              'roles.view', 'roles.create', 'roles.edit', 'roles.delete',
              'settings.view', 'settings.edit',
              'reports.view',
              'projects.view', 'projects.create', 'projects.edit', 'projects.delete', 'projects.addMembers',
            ];
            try {
              const all = await this.prisma.permission.findMany({
                select: { code: true },
              });
              const codes = all.map((p) => p.code).filter(Boolean);
              request.effectivePermissions = Array.from(new Set([...codes, ...fallbackPermissions]));
            } catch (e) {
              request.effectivePermissions = fallbackPermissions;
            }

            return true;
          }
        } catch (error) {
          this.logger.error(`Error checking workspace ownership:`, error);
        }
      }

      // If projectId is provided, check project member permissions first
      let projectRolePermissions: string[] = [];
      let isActiveProjectMember = false;

      if (projectIdNum && workspaceId) {
        try {
          const projectMember = await this.prisma.projectMember.findFirst({
            where: {
              userId: user.id,
              projectId: projectIdNum,
              workspaceId: workspaceId,
              status: 'Active',
            },
            include: {
              projectRole: {
                include: {
                  projectRolePermissions: {
                    include: {
                      permission: true,
                    },
                  },
                },
              },
            },
          });

          isActiveProjectMember = !!projectMember;

          if (projectMember?.projectRole) {
            projectRolePermissions = projectMember.projectRole.projectRolePermissions?.map(
              (prp) => prp.permission.code,
            ) || [];
            this.logger.debug(`User ${user.id} has project role "${projectMember.projectRole.name}" with permissions: ${projectRolePermissions.join(', ')}`);
          }
        } catch (error) {
          this.logger.error(`Error fetching project member permissions for user ${user.id}:`, error);
        }
      }

      let userPermissions: string[] = [];

      if (projectIdNum) {
        // For project-specific actions, user must be an active project member
        if (!isActiveProjectMember) {
          this.logger.warn(`User ${user.id} is not a member of project ${projectIdNum}`);
          throw new ForbiddenException('You must be a member of this project to perform this action.');
        }

        // Whitelist project role permission codes allowed for project-scoped actions
        const allowedProjectPerms = (projectRolePermissions || []).filter((code: string) => { // type inferred from usage
          if (code === 'members.view' || code === 'members.create' || code === 'members.edit' || code === 'members.delete') {
            return true;
          }
          if (code === 'projects.view') {
            return true;
          }
          if (code === 'projects.addMembers') {
            return true;
          }
          if (code === 'projects.manage' || code === 'projects.edit' || code === 'projects.create' || code === 'projects.delete') {
            return true;
          }
          if (code === 'reports.view') {
            return true;
          }
          if (code.startsWith('roles.')) {
            return true;
          }
          if (code.startsWith('settings.')) {
            return true;
          }
          if (code.startsWith('tasks.') || code.startsWith('todos.')) {
            if (code.endsWith('.manage') || code.endsWith('.assign') || code.endsWith('.review')) {
              return false;
            }
            return true;
          }
          return false;
        });

        userPermissions = Array.from(new Set(allowedProjectPerms));

        if (userPermissions.includes('members.view')) {
          userPermissions.push('projects.view');
        }
        if (userPermissions.includes('projects.manage')) {
          userPermissions.push('projects.view', 'projects.addMembers');
          userPermissions.push('members.view', 'members.create', 'members.edit', 'members.delete');
        }

        const hasAnyProjectView = userPermissions.some((code) =>
          code === 'reports.view' ||
          code.startsWith('tasks.view') ||
          code.startsWith('todos.view') ||
          code.startsWith('settings.view') ||
          code.startsWith('roles.view'),
        );
        if (hasAnyProjectView) {
          userPermissions.push('projects.view');
        }

        userPermissions = Array.from(new Set(userPermissions));
        this.logger.debug(`Using union permissions for project ${projectIdNum} (workspace+projectRole)`);
      } else {
        if (workspaceId) {
          const reqMethod: string = (request.method || '').toUpperCase(); // type inferred from usage
          const reqPath: string = (request.originalUrl || request.url || '').split('?')[0]; // type inferred from usage
          const isWorkspaceProjectsList = reqMethod === 'GET' &&
            typeof reqPath === 'string' &&
            /\/workspaces\/\d+\/projects$/.test(reqPath);

          if (isWorkspaceProjectsList) {
            const isMemberInWorkspace = await this.prisma.projectMember.findFirst({
              where: {
                userId: user.id,
                workspaceId: workspaceId,
                status: 'Active',
              },
              select: { id: true },
            });

            if (isMemberInWorkspace) {
              userPermissions = ['projects.view'];
              request.effectivePermissions = userPermissions;
              return true;
            }
          }

          throw new ForbiddenException('Only the workspace owner can perform this action.');
        }

        if (isProjectScopedPath) {
          this.logger.warn(`Project-scoped path but no project context: path=${pathOnly}, projectIdNum=${projectIdNum}`);
          throw new ForbiddenException('You must be a member of this project to perform this action.');
        }

        userPermissions = user.roleDetails?.permissions || [];
      }

      // If user has no permissions for this action, deny access
      if (userPermissions.length === 0) {
        this.logger.warn(`User ${user.id} (${user.email}) has no permissions for this action.`);
        throw new ForbiddenException('User does not have required permissions assigned.');
      }

      request.effectivePermissions = userPermissions;

      // Check if user has all required permissions
      const hasAllPermissions = requiredPermissions.every((permission) =>
        userPermissions.includes(permission),
      );

      if (!hasAllPermissions) {
        throw new ForbiddenException(
          `Missing required permissions: ${requiredPermissions.join(', ')}`,
        );
      }

      return true;
    } catch (error) {
      this.logger.error('PermissionsGuard error:', error);
      // If it's a ForbiddenException, re-throw it
      if (error instanceof ForbiddenException) {
        throw error;
      }
      // Fail secure - deny access on unknown errors
      if (process.env.NODE_ENV === 'production') {
        throw new ForbiddenException('Unable to verify permissions. Please contact administrator.');
      }
      this.logger.error('PermissionsGuard encountered an unexpected error');
      throw new ForbiddenException('Unable to verify permissions. Please try again.');
    }
  }
}
