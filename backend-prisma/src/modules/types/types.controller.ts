import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  ParseIntPipe
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery, ApiParam, ApiBody, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { TypesService } from './types.service';
import { CreateWorkstationTypeDto } from './dto/create-workstation-type.dto';
import { UpdateWorkstationTypeDto } from './dto/update-workstation-type.dto';
import { CreateProjectTypeDto } from './dto/create-project-type.dto';
import { UpdateProjectTypeDto } from './dto/update-project-type.dto';

@ApiTags('types')
@ApiBearerAuth('JWT-auth')
@Controller('types')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class TypesController {
  constructor(private readonly typesService: TypesService) {}

  // ============================================
  // WORKSTATION TASK TYPES
  // ============================================

  @Get('workstation/tasks')
  @RequirePermissions('settings.view')
  @ApiOperation({ summary: 'Get workstation task types' })
  @ApiQuery({ name: 'workspaceId', required: false, description: 'Workspace ID from JWT', type: Number })
  @ApiResponse({ status: 200, description: 'Workstation task types retrieved successfully' })
  async getWorkstationTaskTypes(@Request() req) {
    return this.typesService.getWorkstationTaskTypes(req.user.workspaceId);
  }

  @Post('workstation/tasks')
  @RequirePermissions('settings.edit')
  @ApiOperation({ summary: 'Create workstation task type' })
  @ApiBody({ type: CreateWorkstationTypeDto })
  @ApiResponse({ status: 201, description: 'Workstation task type created successfully' })
  async createWorkstationTaskType(@Request() req, @Body() dto: CreateWorkstationTypeDto) {
    return this.typesService.createWorkstationTaskType(req.user.workspaceId, dto);
  }

  @Put('workstation/tasks/:id')
  @RequirePermissions('settings.edit')
  @ApiOperation({ summary: 'Update workstation task type' })
  @ApiParam({ name: 'id', type: Number })
  @ApiBody({ type: UpdateWorkstationTypeDto })
  @ApiResponse({ status: 200, description: 'Workstation task type updated successfully' })
  async updateWorkstationTaskType(
    @Request() req,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateWorkstationTypeDto
  ) {
    return this.typesService.updateWorkstationTaskType(id, dto);
  }

  @Delete('workstation/tasks/:id')
  @RequirePermissions('settings.edit')
  @ApiOperation({ summary: 'Delete workstation task type' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Workstation task type deleted successfully' })
  async deleteWorkstationTaskType(@Request() req, @Param('id', ParseIntPipe) id: number) {
    return this.typesService.deleteWorkstationTaskType(id);
  }

  // ============================================
  // WORKSTATION EVENT TYPES
  // ============================================

  @Get('workstation/events')
  @RequirePermissions('settings.view')
  @ApiOperation({ summary: 'Get workstation event types' })
  @ApiResponse({ status: 200, description: 'Workstation event types retrieved successfully' })
  async getWorkstationEventTypes(@Request() req) {
    return this.typesService.getWorkstationEventTypes(req.user.workspaceId);
  }

  @Post('workstation/events')
  @RequirePermissions('settings.edit')
  @ApiOperation({ summary: 'Create workstation event type' })
  @ApiBody({ type: CreateWorkstationTypeDto })
  @ApiResponse({ status: 201, description: 'Workstation event type created successfully' })
  async createWorkstationEventType(@Request() req, @Body() dto: CreateWorkstationTypeDto) {
    return this.typesService.createWorkstationEventType(req.user.workspaceId, dto);
  }

  @Put('workstation/events/:id')
  @RequirePermissions('settings.edit')
  @ApiOperation({ summary: 'Update workstation event type' })
  @ApiParam({ name: 'id', type: Number })
  @ApiBody({ type: UpdateWorkstationTypeDto })
  @ApiResponse({ status: 200, description: 'Workstation event type updated successfully' })
  async updateWorkstationEventType(
    @Request() req,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateWorkstationTypeDto
  ) {
    return this.typesService.updateWorkstationEventType(id, dto);
  }

  @Delete('workstation/events/:id')
  @RequirePermissions('settings.edit')
  @ApiOperation({ summary: 'Delete workstation event type' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Workstation event type deleted successfully' })
  async deleteWorkstationEventType(@Request() req, @Param('id', ParseIntPipe) id: number) {
    return this.typesService.deleteWorkstationEventType(id);
  }

  // ============================================
  // PROJECT TASK TYPES
  // ============================================

  @Get('project/:projectId/tasks')
  @RequirePermissions('settings.view')
  @ApiOperation({ summary: 'Get project task types' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiResponse({ status: 200, description: 'Project task types retrieved successfully' })
  async getProjectTaskTypes(@Request() req, @Param('projectId', ParseIntPipe) projectId: number) {
    return this.typesService.getProjectTaskTypes(projectId);
  }

  @Post('project/tasks')
  @RequirePermissions('settings.edit')
  @ApiOperation({ summary: 'Create project task type' })
  @ApiBody({ type: CreateProjectTypeDto })
  @ApiResponse({ status: 201, description: 'Project task type created successfully' })
  async createProjectTaskType(@Request() req, @Body() dto: CreateProjectTypeDto) {
    return this.typesService.createProjectTaskType(dto);
  }

  @Put('project/tasks/:id')
  @RequirePermissions('settings.edit')
  @ApiOperation({ summary: 'Update project task type' })
  @ApiParam({ name: 'id', type: Number })
  @ApiBody({ type: UpdateProjectTypeDto })
  @ApiResponse({ status: 200, description: 'Project task type updated successfully' })
  async updateProjectTaskType(
    @Request() req,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProjectTypeDto
  ) {
    return this.typesService.updateProjectTaskType(id, dto);
  }

  @Delete('project/tasks/:id')
  @RequirePermissions('settings.edit')
  @ApiOperation({ summary: 'Delete project task type' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Project task type deleted successfully' })
  async deleteProjectTaskType(@Request() req, @Param('id', ParseIntPipe) id: number) {
    return this.typesService.deleteProjectTaskType(id);
  }

  // ============================================
  // PROJECT EVENT TYPES
  // ============================================

  @Get('project/:projectId/events')
  @RequirePermissions('settings.view')
  @ApiOperation({ summary: 'Get project event types' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiResponse({ status: 200, description: 'Project event types retrieved successfully' })
  async getProjectEventTypes(@Request() req, @Param('projectId', ParseIntPipe) projectId: number) {
    return this.typesService.getProjectEventTypes(projectId);
  }

  @Post('project/events')
  @RequirePermissions('settings.edit')
  @ApiOperation({ summary: 'Create project event type' })
  @ApiBody({ type: CreateProjectTypeDto })
  @ApiResponse({ status: 201, description: 'Project event type created successfully' })
  async createProjectEventType(@Request() req, @Body() dto: CreateProjectTypeDto) {
    return this.typesService.createProjectEventType(dto);
  }

  @Put('project/events/:id')
  @RequirePermissions('settings.edit')
  @ApiOperation({ summary: 'Update project event type' })
  @ApiParam({ name: 'id', type: Number })
  @ApiBody({ type: UpdateProjectTypeDto })
  @ApiResponse({ status: 200, description: 'Project event type updated successfully' })
  async updateProjectEventType(
    @Request() req,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProjectTypeDto
  ) {
    return this.typesService.updateProjectEventType(id, dto);
  }

  @Delete('project/events/:id')
  @RequirePermissions('settings.edit')
  @ApiOperation({ summary: 'Delete project event type' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Project event type deleted successfully' })
  async deleteProjectEventType(@Request() req, @Param('id', ParseIntPipe) id: number) {
    return this.typesService.deleteProjectEventType(id);
  }

  // ============================================
  // BATCH OPERATIONS
  // ============================================

  @Post('workstation/batch')
  @RequirePermissions('settings.edit')
  @ApiOperation({ summary: 'Batch update workstation types' })
  @ApiBody({ schema: { type: 'object', properties: { taskTypes: { type: 'array', items: { type: 'object', properties: { id: { type: 'number' }, name: { type: 'string' }, colorCode: { type: 'string' }, icon: { type: 'string' }, isEnabled: { type: 'boolean' }, displayOrder: { type: 'number' } } } }, eventTypes: { type: 'array', items: { type: 'object' } } } } })
  @ApiResponse({ status: 200, description: 'Workstation types updated successfully' })
  async batchUpdateWorkstationTypes(
    @Request() req,
    @Body() data: {
      taskTypes: Array<{ id?: number; name: string; colorCode: string; icon?: string; isEnabled: boolean; displayOrder: number }>;
      eventTypes: Array<{ id?: number; name: string; colorCode: string; icon?: string; isEnabled: boolean; displayOrder: number }>;
    }
  ) {
    return this.typesService.batchUpdateWorkstationTypes(
      req.user.workspaceId,
      data.taskTypes,
      data.eventTypes
    );
  }

  // ============================================
  // UTILITY ENDPOINTS
  // ============================================

  @Post('project/:projectId/initialize')
  @RequirePermissions('settings.edit')
  @ApiOperation({ summary: 'Initialize project types from workstation' })
  @ApiParam({ name: 'projectId', type: Number })
  @ApiResponse({ status: 200, description: 'Project types initialized successfully' })
  async initializeProjectTypes(@Request() req, @Param('projectId', ParseIntPipe) projectId: number) {
    return this.typesService.initializeProjectTypesFromWorkstation(projectId);
  }
}
