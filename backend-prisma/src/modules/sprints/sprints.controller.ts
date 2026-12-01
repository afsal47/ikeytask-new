import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query } from '@nestjs/common';
import { SprintsService } from './sprints.service';
import { CreateSprintDto } from './dto/create-sprint.dto';
import { UpdateSprintDto } from './dto/update-sprint.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';

@Controller('sprints')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class SprintsController {
  constructor(private readonly sprintsService: SprintsService) {}

  @Post()
  @RequirePermissions('sprints.create')
  create(@WorkspaceId() workspaceId: number, @Body() createSprintDto: CreateSprintDto) {
    return this.sprintsService.create(createSprintDto);
  }

  @Get()
  @RequirePermissions('sprints.view')
  findAll(@WorkspaceId() workspaceId: number, @Query('projectId') projectId?: string) {
    const parsedProjectId = projectId ? parseInt(projectId, 10) : undefined;
    return this.sprintsService.findAll(parsedProjectId);
  }

  @Get(':id')
  @RequirePermissions('sprints.view')
  findOne(@Param('id') id: string, @WorkspaceId() workspaceId: number) {
    return this.sprintsService.findOne(+id);
  }

  @Patch(':id')
  @RequirePermissions('sprints.edit')
  update(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @Body() updateSprintDto: UpdateSprintDto,
  ) {
    return this.sprintsService.update(+id, updateSprintDto);
  }

  @Delete(':id')
  @RequirePermissions('sprints.delete')
  remove(@Param('id') id: string) {
    return this.sprintsService.remove(+id);
  }

  @Post(':id/tasks')
  @RequirePermissions('sprints.edit')
  addTask(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @Body() body: { taskId: number; storyPoints?: number },
  ) {
    return this.sprintsService.addTaskToSprint(+id, body.taskId, body.storyPoints);
  }

  @Delete(':id/tasks/:taskId')
  @RequirePermissions('sprints.edit')
  removeTask(
    @Param('id') id: string,
    @Param('taskId') taskId: string,
    @WorkspaceId() workspaceId: number,
  ) {
    return this.sprintsService.removeTaskFromSprint(+id, +taskId);
  }
}
