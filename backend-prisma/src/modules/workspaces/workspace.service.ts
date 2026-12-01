import { PrismaService } from "@/core/prisma/prisma.service";
import { Injectable, BadRequestException, ForbiddenException, NotFoundException, Logger } from "@nestjs/common";
import { CreateWorkspaceDto } from "./dto/create-workspace-type";
import { UpdateWorkspaceDto } from "./dto/update-workspace-type";

@Injectable()
export class WorkSpaceService {
  private readonly logger = new Logger(WorkSpaceService.name);

  constructor(private prisma: PrismaService) {}

  async getWorkspacesByTenant(userId?: number) {
    if (userId) {
      const owned = await this.prisma.workspace.findMany({
        where: { ownerId: userId },
        select: {
          id: true, ownerId: true, workspaceCode: true, workspaceName: true,
          description: true, status: true, subscriptionTier: true,
          maxProjects: true, maxStorageMB: true, currentStorageMB: true,
          settings: true, createdDate: true, updatedDate: true,
        },
      });

      const fromProjects = await this.prisma.projectMember.findMany({
        where: { userId, status: 'Active' },
        include: { project: { include: { workspace: true } } },
      });

      const workspaces = fromProjects
        .map((pm) => pm.project?.workspace)
        .filter((ws) => !!ws && ws.status === 'Active');

      const unique = Array.from(new Map([...owned, ...workspaces].map((w) => [w.id, w])).values());
      const sorted = unique.sort((a, b) => a.workspaceName.localeCompare(b.workspaceName));

      return sorted.map((w) => ({ ...w, isOwner: w.ownerId === userId }));
    }

    // No userId provided, return all workspaces (for backward compatibility)
    return this.prisma.workspace.findMany({
      where: {},
      orderBy: { workspaceName: 'asc' },
    });
  }

  /**
   * Create a new workspace with provisioning limit checks
   */
  async createWorkspace(payload: CreateWorkspaceDto, userId: number) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      // Check provisioning limits based on subscription tier
      if ('Free' === 'Free') {
        // Individual plan: only 1 workspace allowed
        const ownedWorkspaces = await tx.workspace.count({
          where: {
            ownerId: userId,
            status: 'Active',
          },
        });

        if (ownedWorkspaces >= 1) {
          throw new BadRequestException(
            'Individual plan allows only 1 workspace. Please upgrade to create more workspaces.'
          );
        }
      }

      // Generate workspace code
      const workspaceCode = `WS-${Date.now()}`;
      const workspaceName = payload.workspaceName || `Workspace ${workspaceCode}`;

      // Determine subscription tier and limits
      const subscriptionTier = 'Free' === 'Free' ? 'Free' : 'Paid';
      const maxProjects = subscriptionTier === 'Free' ? 10 : null; // null = unlimited
      const maxStorageMB = subscriptionTier === 'Free' ? 500 : null; // null = unlimited

      // Create workspace
      const workspace = await tx.workspace.create({
        data: {
          ownerId: userId,
          workspaceCode,
          workspaceName,
          description: payload.description,
          status: 'Active',
          subscriptionTier,
          maxProjects,
          maxStorageMB,
          currentStorageMB: 0,
          settings: payload.settings,
        },
      });

      // Create audit log
      await tx.auditLog.create({
        data: {
          workspaceId: workspace.id,
          userId,
          action: 'workspace.created',
          entityType: 'Workspace',
          entityId: workspace.id,
          details: JSON.stringify({
            workspaceName: workspace.workspaceName,
            subscriptionTier,
          }),
        },
      });

      this.logger.log(`Workspace ${workspace.id} created by user ${userId}`);

      return workspace;
    });
  }

  /**
   * Legacy create method (backward compatibility)
   */
  async create(payload: CreateWorkspaceDto) {
    // This method is deprecated - use createWorkspace instead
    // For backward compatibility, we'll try to infer userId from payload if available
    throw new BadRequestException('Please use createWorkspace method with userId');
  }

  async update(id: number, payload: UpdateWorkspaceDto) {
    const result = await this.prisma.workspace.update({
      where: { id },
      data: {...payload},
    });

    if (!result) {
      throw new Error("Failed to update workspace");
    }

    return result;
  }

  /**
   * Leave a workspace
   */
  // Behavior change from Old: leaving a workspace now removes all project memberships
  // (destructive), not a soft membership flag — matches Server intentionally.
  async leaveWorkspace(workspaceId: number, userId: number) {
    return this.prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.findUnique({
        where: { id: workspaceId },
      });

      if (!workspace) {
        throw new NotFoundException('Workspace not found');
      }

      // Check if user is the owner
      if (workspace.ownerId === userId) {
        throw new BadRequestException(
          'Workspace owner cannot leave. Please dismiss the workspace or transfer ownership first.'
        );
      }

      const projectIds = await tx.project.findMany({
        where: { workspaceId },
        select: { id: true },
      });

      const deleted = await tx.projectMember.deleteMany({
        where: {
          userId,
          projectId: { in: projectIds.map((p) => p.id) },
        },
      });

      if (deleted.count === 0) {
        throw new NotFoundException('You are not a member of any project in this workspace');
      }

      // Notify workspace owner (create audit log)
      await tx.auditLog.create({
        data: {
          workspaceId,
          userId: workspace.ownerId, // Log for owner to see
          action: 'workspace.member.left',
          entityType: 'UserWorkspace',
          entityId: userId,
          details: JSON.stringify({
            leftBy: userId,
            notificationFor: workspace.ownerId,
          }),
        },
      });

      // Also log for the user who left
      await tx.auditLog.create({
        data: {
          workspaceId,
          userId,
          action: 'workspace.left',
          entityType: 'Workspace',
          entityId: workspaceId,
        },
      });

      this.logger.log(`User ${userId} left workspace ${workspaceId}`);

      return { message: 'Successfully left workspace' };
    });
  }

  /**
   * Dismiss a workspace (owner only)
   */
  // KNOWN GAP (matches Server behavior, not a recovery bug): ProjectMember rows under a
  // dismissed workspace are left dangling/unresolved — this method does not clean them up.
  // Preserved to match production; flagged for a deliberate fix decision later.
  async dismissWorkspace(workspaceId: number, userId: number) {
    return this.prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.findUnique({
        where: { id: workspaceId },
      });

      if (!workspace) {
        throw new NotFoundException('Workspace not found');
      }

      // Verify user is the owner
      if (workspace.ownerId !== userId) {
        throw new ForbiddenException('Only the workspace owner can dismiss the workspace');
      }

      // Mark workspace as inactive
      await tx.workspace.update({
        where: { id: workspaceId },
        data: {
          status: 'Inactive',
        },
      });

      // Log for owner
      await tx.auditLog.create({
        data: {
          workspaceId,
          userId,
          action: 'workspace.dismissed',
          entityType: 'Workspace',
          entityId: workspaceId,
        },
      });

      this.logger.log(`Workspace ${workspaceId} dismissed by owner ${userId}`);

      return {
        message: 'Workspace dismissed successfully.',
      };
    });
  }

  /**
   * Get workspace details with member count
   */
  async getWorkspaceDetails(workspaceId: number, userId: number) {
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        projectMembers: {
          where: { status: 'Active' },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                profilePicture: true,
              },
            },
            projectRole: true,
          },
        },
        _count: {
          select: {
            projects: true,
          },
        },
      },
    });

    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }

    // Check if user has access
    const hasAccess = workspace.ownerId === userId || workspace.projectMembers?.some((pm) => pm.userId === userId);
    if (!hasAccess) {
      throw new ForbiddenException('You do not have access to this workspace');
    }

    const uniqueMemberIds = new Set(workspace.projectMembers?.map((pm) => pm.userId) || []);

    return {
      ...workspace,
      memberCount: uniqueMemberIds.size,
      projectCount: workspace._count.projects,
    };
  }
}
