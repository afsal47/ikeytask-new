import { Controller, Get, Post, Body, Patch, Param, Delete, Put, UseGuards, Query, Req, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiBody, ApiQuery } from '@nestjs/swagger';
import { ProjectsService } from './projects.service';
import { ProjectInvitationService } from './project-invitation.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('projects')
@ApiBearerAuth('JWT-auth')
@Controller('projects')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ProjectsController {
  constructor(
    private readonly projectsService: ProjectsService,
    private readonly projectInvitationService: ProjectInvitationService,
  ) {}

  @Post()
  @RequirePermissions('projects.create')
  @ApiOperation({ summary: 'Create a new project' })
  @ApiQuery({ name: 'workspaceId', required: false, description: 'Workspace ID (query, body, or JWT)', type: Number })
  @ApiBody({ type: CreateProjectDto })
  @ApiResponse({ status: 201, description: 'Project created successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  create(
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body() createProjectDto: CreateProjectDto,
  ) {
    // Pass activeWorkspaceId from JWT token
    const activeWorkspaceId = user.activeWorkspaceId || user.workspaceId;
    return this.projectsService.create(user.id, createProjectDto, activeWorkspaceId);
  }

  @Get('get-by-workspace/:workspaceId')
  @RequirePermissions('projects.view')
  @ApiOperation({ summary: 'Get projects by workspace ID' })
  @ApiParam({ name: 'workspaceId', description: 'Workspace ID' })
  @ApiResponse({ status: 200, description: 'Projects retrieved successfully' })
  getByOrganization(
    @Param("workspaceId") workspaceId: number,
    @CurrentUser() user: any,
  ) {
    const userId = user?.id ? Number(user.id) : undefined;
    const tenantId = user?.tenantId ? Number(user.tenantId) : undefined;
    console.log('[ProjectsController] getByWorkspace called:', {
      workspaceId,
      userId,
      tenantId,
      userObject: user
    });
    // Service method signature: getByWorkspace(workspaceId: number, userId?: number, tenantId?: number)
    return this.projectsService.getByWorkspace(workspaceId, userId, tenantId);
  }

  @Get()
  @RequirePermissions('projects.view')
  @ApiOperation({ summary: 'Get all projects in workspace' })
  @ApiQuery({ name: 'workspaceId', required: false, description: 'Workspace ID (query, body, or JWT)', type: Number })
  @ApiResponse({ status: 200, description: 'List of projects retrieved successfully' })
  findAll(@WorkspaceId() workspaceId: number) {
    return this.projectsService.findAll(workspaceId);
  }

  @Get('permissions')
  @RequirePermissions('projects.view')
  @ApiOperation({ summary: 'Get all available permissions for project roles' })
  @ApiQuery({ name: 'workspaceId', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'List of permissions retrieved successfully' })
  getAvailablePermissions(@WorkspaceId() workspaceId: number) {
    return this.projectsService.getAvailablePermissions();
  }

  @Get('roles/available')
  @RequirePermissions('projects.view')
  @ApiOperation({ summary: 'Get project roles for a project (project-scoped)' })
  @ApiQuery({ name: 'workspaceId', required: false, type: Number })
  @ApiQuery({ name: 'projectId', required: true, description: 'Project ID', type: Number })
  @ApiResponse({ status: 200, description: 'Project roles retrieved successfully' })
  getProjectRoles(
    @WorkspaceId() workspaceId: number,
    @Query('projectId') projectId?: string,
  ) {
    const projectIdNum = projectId ? parseInt(projectId, 10) : null;
    return this.projectsService.getProjectRoles(workspaceId, projectIdNum);
  }

  @Post('roles')
  @RequirePermissions('roles.create')
  @ApiOperation({ summary: 'Create project role (scoped to this project only)' })
  @ApiQuery({ name: 'workspaceId', required: false, type: Number })
  @ApiBody({ schema: { type: 'object', properties: { projectId: { type: 'number' }, name: { type: 'string' }, description: { type: 'string', nullable: true }, displayOrder: { type: 'number', nullable: true } }, required: ['projectId', 'name'] } })
  @ApiResponse({ status: 201, description: 'Project role created successfully' })
  createProjectRole(
    @WorkspaceId() workspaceId: number,
    @Body() body: { projectId: number; name: string; description?: string; displayOrder?: number },
  ) {
    return this.projectsService.createProjectRole(body.projectId, workspaceId, body.name, body.description, body.displayOrder);
  }

  @Patch('roles/:roleId')
  @RequirePermissions('roles.edit')
  @ApiOperation({ summary: 'Update project role' })
  @ApiParam({ name: 'roleId', description: 'Project Role ID', type: Number })
  @ApiQuery({ name: 'workspaceId', required: false, type: Number })
  @ApiQuery({ name: 'projectId', required: true, description: 'Project ID', type: Number })
  @ApiBody({ schema: { type: 'object', properties: { name: { type: 'string' }, description: { type: 'string', nullable: true }, displayOrder: { type: 'number', nullable: true } }, required: ['name'] } })
  @ApiResponse({ status: 200, description: 'Project role updated successfully' })
  updateProjectRole(
    @WorkspaceId() workspaceId: number,
    @Param('roleId') roleId: string,
    @Query('projectId') projectId: string,
    @Body() body: { name: string; description?: string; displayOrder?: number },
  ) {
    const projectIdNum = parseInt(projectId, 10);
    if (isNaN(projectIdNum)) throw new BadRequestException('projectId is required');
    return this.projectsService.updateProjectRole(+roleId, projectIdNum, workspaceId, body.name, body.description, body.displayOrder);
  }

  @Delete('roles/:roleId')
  @RequirePermissions('roles.delete')
  @ApiQuery({ name: 'projectId', required: true, description: 'Project ID', type: Number })
  deleteProjectRole(
    @WorkspaceId() workspaceId: number,
    @Param('roleId') roleId: string,
    @Query('projectId') projectId: string,
  ) {
    const projectIdNum = parseInt(projectId, 10);
    if (isNaN(projectIdNum)) throw new BadRequestException('projectId is required');
    return this.projectsService.deleteProjectRole(+roleId, projectIdNum, workspaceId);
  }

  @Put('roles/:roleId/permissions')
  @RequirePermissions('roles.edit')
  @ApiOperation({ summary: 'Assign permissions to a project role' })
  @ApiParam({ name: 'roleId', description: 'Project Role ID' })
  @ApiQuery({ name: 'projectId', required: true, description: 'Project ID', type: Number })
  @ApiBody({ schema: { type: 'object', properties: { permissionIds: { type: 'array', items: { type: 'number' } } } } })
  assignProjectRolePermissions(
    @Param('roleId') roleId: string,
    @WorkspaceId() workspaceId: number,
    @Query('projectId') projectId: string,
    @Body() body: { permissionIds: number[] },
  ) {
    const projectIdNum = parseInt(projectId, 10);
    if (isNaN(projectIdNum)) throw new BadRequestException('projectId is required');
    return this.projectsService.assignProjectRolePermissions(+roleId, projectIdNum, workspaceId, body.permissionIds);
  }

  @Get('roles/:roleId/permissions')
  @RequirePermissions('projects.view')
  @ApiOperation({ summary: 'Get permissions for a project role' })
  @ApiParam({ name: 'roleId', description: 'Project Role ID' })
  @ApiQuery({ name: 'projectId', required: true, description: 'Project ID', type: Number })
  getProjectRolePermissions(
    @Param('roleId') roleId: string,
    @WorkspaceId() workspaceId: number,
    @Query('projectId') projectId: string,
  ) {
    const projectIdNum = parseInt(projectId, 10);
    if (isNaN(projectIdNum)) throw new BadRequestException('projectId is required');
    return this.projectsService.getProjectRolePermissions(+roleId, projectIdNum, workspaceId);
  }

  @Get(':id')
  @RequirePermissions('projects.view')
  @ApiOperation({ summary: 'Get project by ID' })
  @ApiParam({ name: 'id', description: 'Project ID' })
  @ApiResponse({ status: 200, description: 'Project retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Project not found' })
  findOne(@Param('id') id: string, @WorkspaceId() workspaceId: number, @Req() req: any) {
    const perms = Array.isArray(req?.effectivePermissions) ? req.effectivePermissions : [];
    const includeMembers = perms.includes('members.view') || perms.includes('members.create') || perms.includes('members.edit') || perms.includes('members.delete');
    return this.projectsService.findOne(+id, workspaceId, includeMembers);
  }

  @Get(':id/permissions')
  @RequirePermissions('projects.view')
  @ApiOperation({ summary: 'Get effective permissions for current user in this project' })
  @ApiParam({ name: 'id', description: 'Project ID', type: Number })
  @ApiQuery({ name: 'workspaceId', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Effective permissions returned successfully' })
  getProjectPermissions(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Req() req: any,
  ) {
    const effectivePermissions = req?.effectivePermissions;
    const permissions = Array.isArray(effectivePermissions) && effectivePermissions.length > 0
      ? effectivePermissions
      : user?.roleDetails?.permissions || [];
    return { permissions };
  }

  @Patch(':id')
  @RequirePermissions('projects.edit')
  @ApiOperation({ summary: 'Update project' })
  @ApiParam({ name: 'id', description: 'Project ID' })
  @ApiBody({ type: UpdateProjectDto })
  @ApiResponse({ status: 200, description: 'Project updated successfully' })
  @ApiResponse({ status: 404, description: 'Project not found' })
  update(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @Body() updateProjectDto: UpdateProjectDto,
  ) {
    return this.projectsService.update(+id, workspaceId, updateProjectDto);
  }

  @Delete(':id')
  @RequirePermissions('projects.delete')
  @ApiOperation({ summary: 'Delete project' })
  @ApiParam({ name: 'id', description: 'Project ID' })
  @ApiResponse({ status: 200, description: 'Project deleted successfully' })
  @ApiResponse({ status: 404, description: 'Project not found' })
  remove(@Param('id') id: string, @WorkspaceId() workspaceId: number) {
    return this.projectsService.remove(+id, workspaceId);
  }

  @Delete(':id/hard')
  @RequirePermissions('projects.edit')
  @ApiOperation({ summary: 'Hard delete project (workspace owner only)' })
  @ApiParam({ name: 'id', description: 'Project ID', type: Number })
  @ApiQuery({ name: 'workspaceId', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Project deleted successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - only workspace owner can hard delete' })
  hardDelete(@Param('id') id: string, @WorkspaceId() workspaceId: number, @CurrentUser() user: any) {
    return this.projectsService.hardDelete(+id, workspaceId, Number(user.id));
  }

  @Post(':id/members')
  @RequirePermissions('members.create')
  addMember(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @Body() body: { userId: number; projectRoleId: number },
  ) {
    return this.projectsService.addMember(+id, workspaceId, body.userId, body.projectRoleId);
  }

  @Patch(':id/members/role')
  @RequirePermissions('members.edit')
  @ApiOperation({ summary: 'Update project member role' })
  @ApiParam({ name: 'id', description: 'Project ID', type: Number })
  @ApiQuery({ name: 'workspaceId', required: false, type: Number })
  @ApiBody({ schema: { type: 'object', properties: { userId: { type: 'number' }, projectRoleId: { type: 'number' } }, required: ['userId', 'projectRoleId'] } })
  @ApiResponse({ status: 200, description: 'Member role updated successfully' })
  updateMemberRole(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @Body() body: { userId: number; projectRoleId: number },
  ) {
    return this.projectsService.updateMemberRole(+id, workspaceId, body.userId, body.projectRoleId);
  }

  @Delete(':id/members')
  @RequirePermissions('members.delete')
  removeMember(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @Body() body: { userId: number; projectRoleId?: number },
  ) {
    return this.projectsService.removeMember(+id, workspaceId, body.userId, body.projectRoleId);
  }

  @Get(':id/members')
  @RequirePermissions('members.view')
  @ApiOperation({ summary: 'Get project members (project-scoped)' })
  @ApiParam({ name: 'id', description: 'Project ID', type: Number })
  @ApiQuery({ name: 'workspaceId', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Members retrieved successfully' })
  getProjectMembers(@Param('id') id: string, @WorkspaceId() workspaceId: number) {
    return this.projectsService.getProjectMembers(+id, workspaceId);
  }

  // Legacy endpoints for backward compatibility (deprecated)
  @Post(':id/team-leads')
  @RequirePermissions('projects.edit')
  addTeamLead(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @Body('teamLeadId') teamLeadId: number,
  ) {
    return this.projectsService.addTeamLead(+id, workspaceId, teamLeadId);
  }

  @Post(':id/developers')
  @RequirePermissions('projects.edit')
  addDeveloper(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @Body('developerId') developerId: number,
  ) {
    return this.projectsService.addDeveloper(+id, workspaceId, developerId);
  }

  // Project invitation endpoints
  @Post(':id/invitations')
  @RequirePermissions('members.create')
  createProjectInvitation(
    @Param('id') projectId: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body() body: { email: string; projectRoleId?: number },
  ) {
    return this.projectInvitationService.createInvitation(
      +projectId,
      workspaceId,
      body.email,
      body.projectRoleId || null,
      user.id,
    );
  }

  @Get(':id/invitations')
  @RequirePermissions('members.create')
  getProjectInvitations(
    @Param('id') projectId: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
  ) {
    return this.projectInvitationService.getProjectInvitations(+projectId, workspaceId, user.id);
  }

  @Get(':id/invitations/suggestions')
  @RequirePermissions('members.create')
  @ApiOperation({ summary: 'Get project invitation email suggestions for current user' })
  @ApiParam({ name: 'id', description: 'Project ID', type: Number })
  @ApiQuery({ name: 'workspaceId', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Invitation email suggestions retrieved successfully' })
  getProjectInvitationSuggestions(
    @Param('id') projectId: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
  ) {
    return this.projectInvitationService.getInviteEmailSuggestions(+projectId, workspaceId, user.id);
  }

  @Delete('invitations/:invitationId')
  @RequirePermissions('members.create')
  cancelProjectInvitation(
    @Param('invitationId') invitationId: string,
    @CurrentUser() user: any,
  ) {
    return this.projectInvitationService.cancelInvitation(+invitationId, user.id);
  }

  @Post('invitations/:token/accept')
  acceptProjectInvitation(
    @Param('token') token: string,
    @CurrentUser() user: any,
  ) {
    return this.projectInvitationService.acceptInvitation(token, user.id);
  }
}
