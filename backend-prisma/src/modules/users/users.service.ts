import { Injectable, NotFoundException, ForbiddenException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { plainToInstance } from 'class-transformer';
import * as bcrypt from 'bcrypt';
import { ShiftsService } from '../shifts/shifts.service';
import { ProjectsService } from '../projects/projects.service';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private shiftsService: ShiftsService, // Inject ShiftsService for auto-assignment
    private projectsService: ProjectsService,
  ) {}

  async create(createUserDto: CreateUserDto, workspaceId?: number) {
    const targetWorkspaceId = workspaceId;

    if (!targetWorkspaceId) {
      throw new BadRequestException('Workspace ID is required. Use project invitations to add users to projects instead.');
    }

    const workspace = await this.prisma.workspace.findUnique({
      where: { id: targetWorkspaceId },
    });

    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }

    if (workspace.ownerId === undefined || workspace.ownerId === null) {
      throw new ForbiddenException('Only workspace owner can create users');
    }

    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

    // Check if user with same email already exists
    const existingUserByEmail = await this.prisma.user.findFirst({
      where: { email: createUserDto.email?.toLowerCase().trim() },
    });

    if (existingUserByEmail) {
      throw new ConflictException('User with this email already exists');
    }

    const user = await this.prisma.user.create({
      data: {
        userName: createUserDto.userName,
        email: createUserDto.email?.toLowerCase().trim(),
        password: hashedPassword,
        status: 'Active',
      },
    });

    // Auto-assign default shift to user in workspace (if default shift exists)
    try {
      await this.shiftsService.autoAssignDefaultShift(
        user.id,
        workspace.id,
        workspace.ownerId,
      );
    } catch {
      // Silently fail - shift assignment is optional, don't break user creation
    }

    // NOTE: roleId/role/isOwner are hardcoded — Role model removed, no workspace
    // membership join table exists to derive these from at creation time.
    return plainToInstance(UserResponseDto, {
      ...user,
      roleId: null,
      role: undefined,
      isOwner: false,
    }, { excludeExtraneousValues: false });
  }

  /**
   * Returns the workspace owner plus every active project member across the
   * workspace's projects (deduped). This is NOT a workspace-membership list —
   * there is no such join table anymore.
   */
  async findAll(workspaceId: number) {
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        owner: { select: { id: true } },
        projectMembers: {
          where: { status: 'Active' },
          include: {
            user: true,
            projectRole: true,
          },
        },
      },
    });

    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }

    const ownerUser = workspace.owner
      ? await this.prisma.user.findUnique({
          where: { id: workspace.owner.id },
          select: { id: true, firstName: true, lastName: true, userName: true, email: true, profilePicture: true, status: true },
        })
      : null;

    const projectMemberUsers = workspace.projectMembers?.map((pm) => pm.user) || [];

    const uniqueUsers = new Map<number, any>(); // type inferred from usage + schema

    if (ownerUser) {
      uniqueUsers.set(ownerUser.id, {
        ...ownerUser,
        workspaceRole: { id: 0, name: 'Owner', description: null, status: 'Active' },
        isOwner: true,
      });
    }

    for (const u of projectMemberUsers) {
      if (!uniqueUsers.has(u.id)) {
        const pm = workspace.projectMembers?.find((m) => m.userId === u.id);
        uniqueUsers.set(u.id, {
          ...u,
          workspaceRole: pm?.projectRole ? {
            id: pm.projectRole.id,
            name: pm.projectRole.name,
            description: pm.projectRole.description,
            status: pm.projectRole.status,
          } : undefined,
          isOwner: false,
        });
      }
    }

    return Array.from(uniqueUsers.values()).map((u) => plainToInstance(UserResponseDto, {
      ...u,
      roleId: u.workspaceRole?.id ?? null,
      role: u.workspaceRole,
      workspaceRole: u.workspaceRole,
      isOwner: u.isOwner,
    }, { excludeExtraneousValues: false }));
  }

  // KNOWN GAP (matches Server behavior as-is, not a recovery bug): this lookup is not
  // scoped to workspaceId — any caller with users.view permission in any workspace can
  // fetch any user by ID cross-workspace. Preserved intentionally to match production;
  // flagged for a deliberate fix decision later, not silently patched here.
  async findOne(id: number, _workspaceId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return plainToInstance(UserResponseDto, {
      ...user,
      roleId: null,
      role: undefined,
    }, { excludeExtraneousValues: false });
  }

  async update(id: number, updateUserDto: UpdateUserDto) {
    const existingUser = await this.prisma.user.findFirst({
      where: { id },
    });

    if (!existingUser) {
      throw new ForbiddenException('You do not have access to this user');
    }

    const updateData: any = { ...updateUserDto };
    delete updateData.roleId; // roleId accepted but never persisted — Role model removed

    if (updateUserDto.password) {
      updateData.password = await bcrypt.hash(updateUserDto.password, 10);
    }

    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: updateData,
    });

    return plainToInstance(UserResponseDto, {
      ...updatedUser,
      roleId: null,
      role: undefined,
    }, { excludeExtraneousValues: false });
  }

  async remove(id: number) {
    const user = await this.prisma.user.findFirst({
      where: { id },
    });

    if (!user) {
      throw new ForbiddenException('You do not have access to this user');
    }

    return this.prisma.user.delete({
      where: { id },
    });
  }

  // ProjectsService.getProjectRoles not yet reconstructed — Projects module pending.
  async getRolesForTenant(workspaceId: number, projectId?: number) {
    return this.projectsService.getProjectRoles(workspaceId, projectId ?? null);
  }

  // UserWorkspace management methods — UserWorkspace model removed, all three are hard stubs.
  async addUserToWorkspace(_userId: number, _workspaceId: number, _roleId: number | null): Promise<any> {
    throw new BadRequestException('Workspace membership is no longer supported. Use project invitations to add users to projects instead.');
  }

  async removeUserFromWorkspace(_userId: number, _workspaceId: number): Promise<any> {
    throw new BadRequestException('Workspace membership is no longer supported. Remove users from projects instead.');
  }

  async updateUserWorkspaceRole(_userId: number, _workspaceId: number, _roleId: number | null): Promise<any> {
    throw new BadRequestException('Workspace roles are no longer supported. Update project roles instead.');
  }

  /**
   * Unions workspaces the user owns (synthetic Owner role) with workspaces derived
   * from their active project memberships (real ProjectRole). Owned entries take
   * priority on dedupe. No "default workspace" concept anymore.
   */
  async getUserWorkspaces(userId: number) {
    const owned = await this.prisma.workspace.findMany({
      where: { ownerId: userId },
      include: { projectMembers: { where: { userId, status: 'Active' }, include: { projectRole: true } } },
    });

    const fromProjects = await this.prisma.projectMember.findMany({
      where: { userId, status: 'Active' },
      include: { workspace: true, projectRole: true },
    });

    const workspaces = new Map<number, any>(); // type inferred from usage + schema

    for (const w of owned) {
      workspaces.set(w.id, { workspace: w, role: { name: 'Owner' }, defaultWorkspace: false });
    }

    for (const pm of fromProjects) {
      if (!workspaces.has(pm.workspaceId)) {
        workspaces.set(pm.workspaceId, {
          workspace: pm.workspace,
          role: pm.projectRole,
          defaultWorkspace: false,
        });
      }
    }

    return Array.from(workspaces.values()).map(({ workspace, role, defaultWorkspace }) => ({
      workspace,
      role,
      defaultWorkspace,
      workspaceId: workspace.id,
    }));
  }

  async setDefaultWorkspace(_userId: number, _workspaceId: number): Promise<any> {
    throw new BadRequestException('Default workspace is determined by your projects. Switch workspace from the UI.');
  }
}
