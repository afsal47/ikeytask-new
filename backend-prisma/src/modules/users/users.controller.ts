import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiBody, ApiQuery } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';

@ApiTags('users')
@ApiBearerAuth('JWT-auth')
@Controller('users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @RequirePermissions('users.create')
  @ApiOperation({ summary: 'Create a new user' })
  @ApiQuery({ name: 'workspaceId', required: false, description: 'Workspace ID (can be passed as query parameter or will use JWT token workspace)', type: Number })
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({ status: 201, description: 'User created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - invalid input or user already exists' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  create(@WorkspaceId() workspaceId: number, @Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto, workspaceId);
  }

  @Get()
  @RequirePermissions('users.view')
  @ApiOperation({ summary: 'Get all users in workspace' })
  @ApiQuery({ name: 'workspaceId', required: false, description: 'Workspace ID (can be passed as query parameter or will use JWT token workspace)', type: Number })
  @ApiResponse({ status: 200, description: 'List of users retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  findAll(@WorkspaceId() workspaceId: number) {
    return this.usersService.findAll(workspaceId);
  }

  @Get(':id')
  @RequirePermissions('users.view')
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiParam({ name: 'id', description: 'User ID', type: Number })
  @ApiQuery({ name: 'workspaceId', required: false, description: 'Workspace ID (can be passed as query parameter or will use JWT token workspace)', type: Number })
  @ApiResponse({ status: 200, description: 'User retrieved successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  findOne(@Param('id') id: string, @WorkspaceId() workspaceId: number) {
    return this.usersService.findOne(+id, workspaceId);
  }

  @Patch(':id')
  @RequirePermissions('users.edit')
  @ApiOperation({ summary: 'Update user' })
  @ApiParam({ name: 'id', description: 'User ID', type: Number })
  @ApiQuery({ name: 'workspaceId', required: false, description: 'Workspace ID (can be passed as query parameter or will use JWT token workspace)', type: Number })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({ status: 200, description: 'User updated successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  update(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.update(+id, updateUserDto);
  }

  @Delete(':id')
  @RequirePermissions('users.delete')
  @ApiOperation({ summary: 'Delete user' })
  @ApiParam({ name: 'id', description: 'User ID', type: Number })
  @ApiQuery({ name: 'workspaceId', required: false, description: 'Workspace ID (can be passed as query parameter or will use JWT token workspace)', type: Number })
  @ApiResponse({ status: 200, description: 'User deleted successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  remove(@Param('id') id: string, @WorkspaceId() workspaceId: number) {
    return this.usersService.remove(+id);
  }

  @Get('roles/available')
  @RequirePermissions('users.view')
  @ApiOperation({ summary: 'Get available roles for workspace' })
  @ApiQuery({ name: 'workspaceId', required: false, description: 'Workspace ID (can be passed as query parameter or will use JWT token workspace)', type: Number })
  @ApiResponse({ status: 200, description: 'List of available roles retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  getAvailableRoles(@WorkspaceId() workspaceId: number) {
    return this.usersService.getRolesForTenant(workspaceId);
  }

  // UserWorkspace management endpoints
  @Get(':id/workspaces')
  @RequirePermissions('users.view')
  @ApiOperation({ summary: 'Get user workspaces' })
  @ApiParam({ name: 'id', description: 'User ID', type: Number })
  @ApiQuery({ name: 'workspaceId', required: false, description: 'Workspace ID (can be passed as query parameter or will use JWT token workspace)', type: Number })
  @ApiResponse({ status: 200, description: 'User workspaces retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  getUserWorkspaces(@Param('id') id: string, @WorkspaceId() workspaceId: number) {
    return this.usersService.getUserWorkspaces(+id);
  }

  @Post(':id/workspaces')
  @RequirePermissions('users.edit')
  @ApiOperation({ summary: 'Add user to workspace' })
  @ApiParam({ name: 'id', description: 'User ID', type: Number })
  @ApiQuery({ name: 'workspaceId', required: false, description: 'Workspace ID (can be passed as query parameter or will use JWT token workspace)', type: Number })
  @ApiBody({ schema: { type: 'object', properties: { workspaceId: { type: 'number' }, roleId: { type: 'number', nullable: true } }, required: ['workspaceId'] } })
  @ApiResponse({ status: 201, description: 'User added to workspace successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  addUserToWorkspace(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @Body() body: { workspaceId: number; roleId?: number },
  ) {
    return this.usersService.addUserToWorkspace(+id, body.workspaceId, body.roleId || null);
  }

  @Patch(':id/workspaces/:workspaceId')
  @RequirePermissions('users.edit')
  @ApiOperation({ summary: 'Update user workspace role' })
  @ApiParam({ name: 'id', description: 'User ID', type: Number })
  @ApiParam({ name: 'workspaceId', description: 'Target workspace ID', type: Number })
  @ApiQuery({ name: 'workspaceId', required: false, description: 'Current workspace ID (can be passed as query parameter or will use JWT token workspace)', type: Number })
  @ApiBody({ schema: { type: 'object', properties: { roleId: { type: 'number', nullable: true } } } })
  @ApiResponse({ status: 200, description: 'User workspace role updated successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  updateUserWorkspaceRole(
    @Param('id') id: string,
    @Param('workspaceId') targetWorkspaceId: string,
    @WorkspaceId() currentWorkspaceId: number,
    @Body() body: { roleId?: number },
  ) {
    return this.usersService.updateUserWorkspaceRole(+id, +targetWorkspaceId, body.roleId || null);
  }

  @Delete(':id/workspaces/:workspaceId')
  @RequirePermissions('users.edit')
  @ApiOperation({ summary: 'Remove user from workspace' })
  @ApiParam({ name: 'id', description: 'User ID', type: Number })
  @ApiParam({ name: 'workspaceId', description: 'Target workspace ID', type: Number })
  @ApiQuery({ name: 'workspaceId', required: false, description: 'Current workspace ID (can be passed as query parameter or will use JWT token workspace)', type: Number })
  @ApiResponse({ status: 200, description: 'User removed from workspace successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  removeUserFromWorkspace(
    @Param('id') id: string,
    @Param('workspaceId') targetWorkspaceId: string,
    @WorkspaceId() currentWorkspaceId: number,
  ) {
    return this.usersService.removeUserFromWorkspace(+id, +targetWorkspaceId);
  }

  @Patch(':id/workspaces/:workspaceId/default')
  @RequirePermissions('users.edit')
  @ApiOperation({ summary: 'Set default workspace for user' })
  @ApiParam({ name: 'id', description: 'User ID', type: Number })
  @ApiParam({ name: 'workspaceId', description: 'Target workspace ID', type: Number })
  @ApiQuery({ name: 'workspaceId', required: false, description: 'Current workspace ID (can be passed as query parameter or will use JWT token workspace)', type: Number })
  @ApiResponse({ status: 200, description: 'Default workspace set successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  setDefaultWorkspace(
    @Param('id') id: string,
    @Param('workspaceId') targetWorkspaceId: string,
    @WorkspaceId() currentWorkspaceId: number,
  ) {
    return this.usersService.setDefaultWorkspace(+id, +targetWorkspaceId);
  }
}
