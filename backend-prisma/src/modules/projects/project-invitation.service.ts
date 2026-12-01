import { Injectable, NotFoundException, BadRequestException, ForbiddenException, Logger } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class ProjectInvitationService {
  private readonly logger = new Logger(ProjectInvitationService.name);

  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
    private configService: ConfigService
  ) {}

  /**
   * Create a project invitation
   */
  async createInvitation(
    projectId: number,
    workspaceId: number, // JWT workspaceId (may not match project's workspace)
    email: string,
    projectRoleId: number | null,
    invitedBy: number,
  ) {
    return this.prisma.$transaction(async (tx) => {
      // First, get the project to find its actual workspaceId
      const project = await tx.project.findUnique({
        where: { id: projectId },
        include: {
          workspace: true,
          members: {
            where: {
              userId: invitedBy,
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
          },
        },
      });

      if (!project) {
        throw new NotFoundException('Project not found');
      }

      // Use the project's actual workspaceId
      const projectWorkspaceId = project.workspaceId;

      // Check if user has permission to invite members to this project
      // User can invite if:
      // 1. They are the workspace owner
      // 2. They have members.create / projects.addMembers / projects.manage permission through their project role
      const isOwner = project.workspace.ownerId === invitedBy;

      const userProjectMember = project.members.find((m) => m.userId === invitedBy);
      const projectPermissions = userProjectMember?.projectRole?.projectRolePermissions?.map((prp) => prp.permission.code) || [];
      const hasProjectPermission =
        projectPermissions.includes('members.create') ||
        projectPermissions.includes('projects.addMembers') ||
        projectPermissions.includes('projects.manage');

      if (!isOwner && !hasProjectPermission) {
        throw new ForbiddenException('You do not have permission to send project invitations');
      }

      // Check if user is already a project member
      const existingProjectMember = await tx.projectMember.findFirst({
        where: {
          projectId,
          user: {
            email: email.toLowerCase().trim(),
          },
          status: 'Active',
        },
      });

      if (existingProjectMember) {
        throw new BadRequestException('User is already a member of this project');
      }

      // Check if there's a pending invitation
      const existingInvitation = await tx.projectInvitation.findFirst({
        where: {
          projectId,
          email: email.toLowerCase().trim(),
          status: 'Pending',
          expiresAt: {
            gt: new Date(),
          },
        },
      });

      if (existingInvitation) {
        throw new BadRequestException('An invitation already exists for this email to this project');
      }

      // Generate unique token
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 1); // 1 day expiration

      // Create invitation
      const invitation = await tx.projectInvitation.create({
        data: {
          workspaceId: projectWorkspaceId, // Use project's workspaceId, not JWT workspaceId
          projectId,
          email: email.toLowerCase().trim(),
          projectRoleId,
          token,
          invitedBy,
          expiresAt,
          status: 'Pending',
        },
        include: {
          project: {
            select: {
              id: true,
              projectName: true,
            },
          },
          projectRole: true,
        },
      });

      // Create audit log
      await tx.auditLog.create({
        data: {
          workspaceId: projectWorkspaceId, // Use project's workspaceId
          userId: invitedBy,
          action: 'project.invitation.sent',
          entityType: 'ProjectInvitation',
          entityId: invitation.id,
          details: JSON.stringify({
            email: invitation.email,
            projectId: projectId,
            projectRoleId: projectRoleId,
          }),
        },
      });

      // Send email notification
      try {
        const frontendUrl = this.configService.get('FRONTEND_URL') || 'http://localhost:4200';
        const invitationLink = `${frontendUrl}/auth/accept-project-invitation?token=${invitation.token}`;

        // Get inviter name
        const inviter = await tx.user.findUnique({
          where: { id: invitedBy },
          select: { firstName: true, lastName: true, userName: true },
        });
        const inviterName = inviter
          ? `${inviter.firstName || ''} ${inviter.lastName || ''}`.trim() || inviter.userName || 'Someone'
          : 'Someone';

        await this.emailService.sendProjectInvitation(
          invitation.email,
          project.projectName,
          inviterName,
          invitationLink
        );
        this.logger.log(`✅ Project invitation email sent successfully to ${email} for project ${project.projectName}`);
      } catch (error: any) {
        this.logger.error(`❌ Failed to send project invitation email to ${email}:`, error);
        this.logger.error(`Error details:`, error?.message || error);
        this.logger.error(`Full error:`, JSON.stringify(error, null, 2));
        // Don't fail invitation creation if email fails - log it for manual follow-up
        // But log extensively so we can debug the issue
      }

      return invitation;
    });
  }

  /**
   * Accept a project invitation
   * This will add user to the project with the specified project role
   * (no more auto-adding to workspace — UserWorkspace membership no longer exists)
   */
  async acceptInvitation(token: string, userId: number) {
    return this.prisma.$transaction(async (tx) => {
      // Find invitation
      const invitation = await tx.projectInvitation.findUnique({
        where: { token },
        include: {
          project: {
            include: {
              workspace: true,
            },
          },
          inviter: true,
        },
      });

      if (!invitation) {
        throw new NotFoundException('Invitation not found');
      }

      if (invitation.status !== 'Pending') {
        throw new BadRequestException('Invitation is no longer valid');
      }

      if (invitation.expiresAt < new Date()) {
        // Mark as expired
        await tx.projectInvitation.update({
          where: { id: invitation.id },
          data: { status: 'Expired' },
        });
        throw new BadRequestException('Invitation has expired');
      }

      // Verify user email matches invitation email
      const user = await tx.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      // Compare emails with trimming and lowercasing to handle any whitespace issues
      const userEmail = user.email.toLowerCase().trim();
      const invitationEmail = invitation.email.toLowerCase().trim();

      if (userEmail !== invitationEmail) {
        this.logger.warn(`Email mismatch: user email="${user.email}", invitation email="${invitation.email}"`);
        throw new ForbiddenException('This invitation is for a different email address');
      }

      // Check if user is already a project member
      const existingProjectMember = await tx.projectMember.findFirst({
        where: {
          projectId: invitation.projectId,
          userId,
          status: 'Active',
        },
      });

      if (existingProjectMember) {
        // Mark invitation as accepted anyway
        await tx.projectInvitation.update({
          where: { id: invitation.id },
          data: {
            status: 'Accepted',
            acceptedAt: new Date(),
          },
        });
        throw new BadRequestException('You are already a member of this project');
      }

      // Get project role to assign (use invitation role or default project role, scoped to this project)
      let projectRoleToAssign = invitation.projectRoleId;
      if (!projectRoleToAssign) {
        const defaultProjectRole = await tx.projectRole.findFirst({
          where: {
            projectId: invitation.projectId,
            name: 'Member',
            status: 'Active',
          },
        });
        projectRoleToAssign = defaultProjectRole?.id || null;

        if (!projectRoleToAssign) {
          throw new BadRequestException('No default project role found in this project. Please specify a project role in the invitation.');
        }
      }

      // Add user to project
      await tx.projectMember.create({
        data: {
          workspaceId: invitation.workspaceId,
          projectId: invitation.projectId,
          userId,
          projectRoleId: projectRoleToAssign,
          status: 'Active',
        },
      });

      // Update invitation
      await tx.projectInvitation.update({
        where: { id: invitation.id },
        data: {
          status: 'Accepted',
          acceptedAt: new Date(),
        },
      });

      // Create audit log for project membership
      await tx.auditLog.create({
        data: {
          workspaceId: invitation.workspaceId,
          userId,
          action: 'project.member.joined',
          entityType: 'ProjectMember',
          entityId: invitation.projectId,
          details: JSON.stringify({
            invitationId: invitation.id,
            projectRoleId: projectRoleToAssign,
          }),
        },
      });

      this.logger.log(`User ${userId} accepted invitation to project ${invitation.projectId}`);

      // Get project details for return
      const project = await tx.project.findUnique({
        where: { id: invitation.projectId },
        select: {
          id: true,
          projectName: true,
          workspaceId: true,
        },
      });

      return {
        message: 'Project invitation accepted successfully',
        project: project,
        workspaceId: invitation.workspaceId,
      };
    });
  }

  /**
   * Get invitations for a project
   */
  async getProjectInvitations(projectId: number, workspaceId: number, userId: number) {
    const effectiveWorkspaceId = workspaceId ?? (await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { workspaceId: true },
    }))?.workspaceId;

    if (!effectiveWorkspaceId) {
      throw new NotFoundException('Project not found or does not belong to this workspace');
    }

    const project = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId: effectiveWorkspaceId },
      include: {
        workspace: true,
        members: {
          where: { userId, status: 'Active' },
          include: {
            projectRole: {
              include: {
                projectRolePermissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });

    if (!project) {
      throw new NotFoundException('Project not found or does not belong to this workspace');
    }

    // Check if user is owner or has project-role permission to manage members
    const isOwner = project.workspace.ownerId === userId;
    const pm = project.members.find((m) => m.userId === userId);
    const hasPermission = pm?.projectRole?.projectRolePermissions?.some(
      (prp) =>
        prp.permission?.code === 'members.create' ||
        prp.permission?.code === 'projects.addMembers' ||
        prp.permission?.code === 'projects.manage',
    );

    if (!isOwner && !hasPermission) {
      throw new ForbiddenException('You do not have permission to view project invitations');
    }

    return this.prisma.projectInvitation.findMany({
      where: { projectId },
      include: {
        projectRole: true,
        inviter: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: { createdDate: 'desc' },
    });
  }

  /**
   * Get email suggestions for inviting to a project — previously-invited emails
   * (by this caller, in this workspace) that aren't already active project members
   */
  async getInviteEmailSuggestions(projectId: number, workspaceId: number, userId: number) {
    const effectiveWorkspaceId = workspaceId ?? (await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { workspaceId: true },
    }))?.workspaceId;

    if (!effectiveWorkspaceId) {
      throw new NotFoundException('Project not found or does not belong to this workspace');
    }

    const project = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId: effectiveWorkspaceId },
      include: {
        workspace: true,
        members: {
          where: { userId, status: 'Active' },
          include: {
            projectRole: {
              include: {
                projectRolePermissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });

    if (!project) {
      throw new NotFoundException('Project not found or does not belong to this workspace');
    }

    const isOwner = project.workspace.ownerId === userId;
    const member = project.members[0];
    const hasPermission = member?.projectRole?.projectRolePermissions?.some(
      (prp) =>
        prp.permission?.code === 'members.create' ||
        prp.permission?.code === 'projects.addMembers' ||
        prp.permission?.code === 'projects.manage',
    ) ?? false;

    if (!isOwner && !hasPermission) {
      throw new ForbiddenException('You do not have permission to view invitation suggestions');
    }

    const invitations = await this.prisma.projectInvitation.findMany({
      where: {
        workspaceId: effectiveWorkspaceId,
        invitedBy: userId,
        status: { in: ['Pending', 'Accepted'] },
      },
      select: { email: true },
      orderBy: { createdDate: 'desc' },
      distinct: ['email'],
    });

    const memberEmails = new Set<string>();
    const projectMembers = await this.prisma.projectMember.findMany({
      where: {
        projectId,
        status: 'Active',
      },
      include: {
        user: {
          select: { email: true },
        },
      },
    });

    for (const m of projectMembers) {
      if (m.user?.email) {
        memberEmails.add(m.user.email.toLowerCase().trim());
      }
    }

    const seen = new Set<string>();
    const emails: string[] = [];
    for (const inv of invitations) {
      const normalized = inv.email.toLowerCase().trim();
      if (!seen.has(normalized) && !memberEmails.has(normalized)) {
        seen.add(normalized);
        emails.push(inv.email);
      }
    }

    return emails;
  }

  /**
   * Cancel an invitation
   */
  async cancelInvitation(invitationId: number, userId: number) {
    return this.prisma.$transaction(async (tx) => {
      const invitation = await tx.projectInvitation.findUnique({
        where: { id: invitationId },
        include: {
          project: {
            include: {
              workspace: true,
            },
          },
        },
      });

      if (!invitation) {
        throw new NotFoundException('Invitation not found');
      }

      // Verify user has permission
      const isOwner = invitation.project.workspace.ownerId === userId;
      const projectMember = await tx.projectMember.findFirst({
        where: {
          userId,
          projectId: invitation.projectId,
          status: 'Active',
        },
        include: {
          projectRole: {
            include: {
              projectRolePermissions: { include: { permission: true } },
            },
          },
        },
      });

      const hasPermission = projectMember?.projectRole?.projectRolePermissions?.some(
        (prp) =>
          prp.permission?.code === 'members.create' ||
          prp.permission?.code === 'projects.addMembers' ||
          prp.permission?.code === 'projects.manage',
      );

      if (!isOwner && !hasPermission && invitation.invitedBy !== userId) {
        throw new ForbiddenException('You do not have permission to cancel this invitation');
      }

      if (invitation.status !== 'Pending') {
        throw new BadRequestException('Only pending invitations can be cancelled');
      }

      await tx.projectInvitation.update({
        where: { id: invitationId },
        data: { status: 'Cancelled' },
      });

      // Create audit log
      await tx.auditLog.create({
        data: {
          workspaceId: invitation.workspaceId,
          userId,
          action: 'project.invitation.cancelled',
          entityType: 'ProjectInvitation',
          entityId: invitationId,
        },
      });

      return { message: 'Invitation cancelled successfully' };
    });
  }
}
