import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards, Req, ForbiddenException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiBody, ApiQuery } from '@nestjs/swagger';
import { TodosService } from './todos.service';
import { CreateProjectTodoDto } from './dto/create-project-todo.dto';
import { UpdateProjectTodoDto } from './dto/update-project-todo.dto';
import { ConvertTodosDto } from './dto/convert-todos.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('todos')
@ApiBearerAuth('JWT-auth')
@Controller('projects/:projectId/todos')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class TodosController {
  constructor(private readonly todosService: TodosService) {}

  @Post()
  @RequirePermissions('todos.create')
  @ApiOperation({ summary: 'Create a new todo in a project' })
  @ApiParam({ name: 'projectId', description: 'Project ID', type: Number })
  @ApiBody({ type: CreateProjectTodoDto })
  @ApiResponse({ status: 201, description: 'Todo created successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Project not found' })
  create(
    @Param('projectId') projectId: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body() createTodoDto: CreateProjectTodoDto,
  ) {
    const activeWorkspaceId = user.activeWorkspaceId || user.workspaceId;
    return this.todosService.create(user.id, activeWorkspaceId, {
      ...createTodoDto,
      projectId: +projectId,
    });
  }

  @Get()
  @RequirePermissions('todos.view')
  @ApiOperation({ summary: 'Get all todos for a project' })
  @ApiParam({ name: 'projectId', description: 'Project ID', type: Number })
  @ApiQuery({ name: 'includeConverted', required: false, type: Boolean, description: 'Include converted todos' })
  @ApiResponse({ status: 200, description: 'List of todos retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  findAll(
    @Req() req: any,
    @Param('projectId') projectId: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Query('includeConverted') includeConverted?: string,
  ) {
    const perms = req.effectivePermissions;
    if (!perms || !Array.isArray(perms) || !perms.includes('todos.view')) {
      throw new ForbiddenException('Missing required permissions: todos.view');
    }
    return this.todosService.findAll(
      +projectId,
      user.id,
      includeConverted === 'true',
    );
  }

  @Get(':id')
  @RequirePermissions('todos.view')
  @ApiOperation({ summary: 'Get a todo by ID' })
  @ApiParam({ name: 'projectId', description: 'Project ID', type: Number })
  @ApiParam({ name: 'id', description: 'Todo ID', type: Number })
  @ApiResponse({ status: 200, description: 'Todo retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Todo not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  findOne(
    @Req() req: any,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
  ) {
    const perms = req.effectivePermissions;
    if (!perms || !Array.isArray(perms) || !perms.includes('todos.view')) {
      throw new ForbiddenException('Missing required permissions: todos.view');
    }
    return this.todosService.findOne(+projectId, +id, user.id);
  }

  @Patch(':id')
  @RequirePermissions('todos.edit')
  @ApiOperation({ summary: 'Update a todo' })
  @ApiParam({ name: 'projectId', description: 'Project ID', type: Number })
  @ApiParam({ name: 'id', description: 'Todo ID', type: Number })
  @ApiBody({ type: UpdateProjectTodoDto })
  @ApiResponse({ status: 200, description: 'Todo updated successfully' })
  @ApiResponse({ status: 404, description: 'Todo not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions or cannot update converted todo' })
  update(
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body() updateTodoDto: UpdateProjectTodoDto,
  ) {
    return this.todosService.update(+projectId, +id, user.id, updateTodoDto);
  }

  @Delete(':id')
  @RequirePermissions('todos.delete')
  @ApiOperation({ summary: 'Delete a todo' })
  @ApiParam({ name: 'projectId', description: 'Project ID', type: Number })
  @ApiParam({ name: 'id', description: 'Todo ID', type: Number })
  @ApiResponse({ status: 200, description: 'Todo deleted successfully' })
  @ApiResponse({ status: 404, description: 'Todo not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  remove(
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
  ) {
    return this.todosService.remove(+projectId, +id, user.id);
  }

  @Post('convert')
  @RequirePermissions('tasks.create')
  @ApiOperation({ summary: 'Convert todos to a task' })
  @ApiParam({ name: 'projectId', description: 'Project ID', type: Number })
  @ApiBody({ type: ConvertTodosDto })
  @ApiResponse({ status: 201, description: 'Todos converted to task successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Project or todos not found' })
  convertToTask(
    @Param('projectId') projectId: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body() convertTodosDto: ConvertTodosDto,
  ) {
    const activeWorkspaceId = user.activeWorkspaceId || user.workspaceId;
    return this.todosService.convertToTask(
      activeWorkspaceId,
      user.id,
      +projectId,
      convertTodosDto,
    );
  }
}















