import { JwtAuthGuard } from "@/common/guards/jwt-auth.guard";
import { PermissionsGuard } from "@/common/guards/permissions.guard";
import { RequirePermissions } from "@/common/decorators/permissions.decorator";
import { CurrentUser } from "@/common/decorators/current-user.decorator";
import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards, BadRequestException } from "@nestjs/common";
import { WorkSpaceService } from "./workspace.service";
import { WorkspaceInvitationService } from "./workspace-invitation.service";
import { CreateWorkspaceDto } from "./dto/create-workspace-type";
import { UpdateWorkspaceDto } from "./dto/update-workspace-type";
import { ProjectsService } from "../projects/projects.service";

@Controller("workspaces")
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class WorkspaceController {
  constructor(
    private readonly workspaceservice: WorkSpaceService,
    private readonly invitationService: WorkspaceInvitationService,
    private readonly projectsService: ProjectsService,
  ) {}

  @Get(":tenantId")
  @RequirePermissions('workspaces.view')
  getWorkspacesByTenant(@Param("tenantId") workspaceId: number, @CurrentUser() user: any) {
    // Get userId from authenticated user
    const userId = user?.id;
    return this.workspaceservice.getWorkspacesByTenant(userId);
  }

  @Post()
  @RequirePermissions('workspaces.create')
  createWorkspace(@Body() payload: CreateWorkspaceDto, @CurrentUser() user: any) {
    return this.workspaceservice.createWorkspace(payload, user.id);
  }
  
  @Get(":id/details")
  @RequirePermissions('workspaces.view')
  getWorkspaceDetails(@Param("id") id: number, @CurrentUser() user: any) {
    return this.workspaceservice.getWorkspaceDetails(id, user.id);
  }

  @Get(":workspaceId/projects")
  @RequirePermissions('projects.view')
  getWorkspaceProjects(@Param("workspaceId") workspaceId: number, @CurrentUser() user: any) {
    const userId = user?.id ? Number(user.id) : undefined;
    const tenantId = user?.tenantId ? Number(user.tenantId) : undefined;
    console.log('[WorkspaceController] getWorkspaceProjects called:', { 
      workspaceId, 
      userId, 
      tenantId,
      userObject: user 
    });
    return this.projectsService.getByWorkspace(workspaceId, userId, tenantId);
  }

  @Post(":id/leave")
  @RequirePermissions('workspaces.view')
  leaveWorkspace(@Param("id") id: number, @CurrentUser() user: any) {
    return this.workspaceservice.leaveWorkspace(id, user.id);
  }

  @Delete(":id/dismiss")
  @RequirePermissions('workspaces.delete')
  dismissWorkspace(@Param("id") id: number, @CurrentUser() user: any) {
    return this.workspaceservice.dismissWorkspace(id, user.id);
  }
  
  @Patch(":id")
  @RequirePermissions('workspaces.edit')
  updateWorkspace(@Param("id") id: number, @Body() payload: UpdateWorkspaceDto) {
    return this.workspaceservice.update(id, payload);
  }

  // Invitation endpoints
  @Post(":id/invitations")
  @RequirePermissions('users.create')
  createInvitation(
    @Param("id") workspaceId: number,
    @Body() body: { email: string; roleId?: number },
    @CurrentUser() user: any,
  ) {
    // Normalize email: trim and lowercase
    const normalizedEmail = body.email?.trim().toLowerCase() || '';
    
    if (!normalizedEmail) {
      throw new BadRequestException('Email is required');
    }
    
    return this.invitationService.createInvitation(
      workspaceId,
      normalizedEmail,
      body.roleId || null,
      user.id,
    );
  }

  @Get(":id/invitations")
  @RequirePermissions('users.create')
  getInvitations(@Param("id") workspaceId: number, @CurrentUser() user: any) {
    return this.invitationService.getWorkspaceInvitations(workspaceId, user.id);
  }

  @Post("invitations/:token/accept")
  acceptInvitation(@Param("token") token: string, @CurrentUser() user: any) {
    return this.invitationService.acceptInvitation(token, user.id);
  }

  @Delete("invitations/:id")
  @RequirePermissions('users.create')
  cancelInvitation(@Param("id") invitationId: number, @CurrentUser() user: any) {
    return this.invitationService.cancelInvitation(invitationId, user.id);
  }
}
