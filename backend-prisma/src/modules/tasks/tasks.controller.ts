import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards, Put, UseInterceptors, UploadedFile, Res, StreamableFile, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiBody, ApiConsumes } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import * as fs from 'fs';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { CreateTimeLogDto } from './dto/create-time-log.dto';
import { StartTimerDto } from './dto/start-timer.dto';
import { StopTimerDto } from './dto/stop-timer.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { validateFileType } from '../../common/utils/file-upload.validator';

@ApiTags('tasks')
@ApiBearerAuth('JWT-auth')
@Controller('tasks')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class TasksController {
  private readonly logger = new Logger(TasksController.name);

  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @RequirePermissions('tasks.create')
  @ApiOperation({ summary: 'Create a new task' })
  @ApiBody({ type: CreateTaskDto })
  @ApiResponse({ status: 201, description: 'Task created successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async create(
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body() createTaskDto: CreateTaskDto,
  ) {
    try {
      const createdTask = await this.tasksService.create(user.id, createTaskDto);
      return createdTask;
    } catch (error) {
      this.logger.error('Error creating task:', error);
      throw error;
    }
  }

  @Get('my-work')
  // No permission required - all workspace members should be able to see their own assigned tasks
  @ApiOperation({ summary: 'Get all tasks assigned to the current user across all projects in the workspace' })
  @ApiResponse({ status: 200, description: 'List of assigned tasks retrieved successfully' })
  findMyWorkTasks(
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
  ) {
    this.logger.debug(`[findMyWorkTasks] workspaceId from decorator: ${workspaceId}, userId: ${user.id}`);
    this.logger.debug(`[findMyWorkTasks] User object workspaceId: ${user.workspaceId}, activeWorkspace: ${JSON.stringify(user.activeWorkspace)}, userWorkspaces: ${JSON.stringify(user.userWorkspaces)}`);
    
    if (!workspaceId) {
      this.logger.warn(`[findMyWorkTasks] No workspaceId found from decorator for user ${user.id}`);
      // Try to get workspaceId from user object
      const userWorkspaceId = user.workspaceId || user.activeWorkspace?.id;
      if (userWorkspaceId) {
        this.logger.debug(`[findMyWorkTasks] Using workspaceId from user object: ${userWorkspaceId}`);
        return this.tasksService.findMyWorkTasks(userWorkspaceId, user.id);
      }
      this.logger.error(`[findMyWorkTasks] No workspaceId available for user ${user.id}`);
      throw new Error('Workspace ID is required');
    }
    return this.tasksService.findMyWorkTasks(workspaceId, user.id);
  }

  @Get(':projectId')
  @RequirePermissions('tasks.view')
  @ApiOperation({ summary: 'Get all tasks for a project' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiResponse({ status: 200, description: 'List of tasks retrieved successfully' })
  findAll(
    @WorkspaceId() workspaceId: number,
    @Param('projectId') projectId: string,
    @CurrentUser() user: any,
  ) {
    return this.tasksService.findAll(+projectId, user.id);
  }

  @Get('get_by_id/:id')
  @RequirePermissions('tasks.view')
  @ApiOperation({ summary: 'Get task by ID' })
  @ApiParam({ name: 'id', description: 'Task ID' })
  @ApiResponse({ status: 200, description: 'Task retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  findOne(@Param('id') id: string, @WorkspaceId() workspaceId: number) {
    return this.tasksService.findOne(+id);
  }

  @Patch(':id')
  @RequirePermissions('tasks.edit')
  @ApiOperation({ summary: 'Update task' })
  @ApiParam({ name: 'id', description: 'Task ID' })
  @ApiBody({ type: UpdateTaskDto })
  @ApiResponse({ status: 200, description: 'Task updated successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  update(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body() updateTaskDto: UpdateTaskDto,
  ) {
    return this.tasksService.update(+id, updateTaskDto, user.id);
  }

  @Delete(':id')
  @RequirePermissions('tasks.delete')
  @ApiOperation({ summary: 'Delete task' })
  @ApiParam({ name: 'id', description: 'Task ID' })
  @ApiResponse({ status: 200, description: 'Task deleted successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  remove(@Param('id') id: string, @WorkspaceId() workspaceId: number, @CurrentUser() user: any) {
    return this.tasksService.remove(+id, user.id);
  }

  @Post(':id/comments')
  // Allow comments for assigned users and project members (permission check in service)
  addComment(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body('commentText') commentText: string,
  ) {
    return this.tasksService.addComment(+id, user.id, commentText);
  }

  @Put(':id/status')
  // Allow assigned users to update status without tasks.edit permission
  // Permission check is done in the service
  updateStatus(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body() updateStatusDto: UpdateTaskStatusDto,
  ) {
    return this.tasksService.updateTaskStatus(+id, user.id, updateStatusDto);
  }

  @Post(':id/reviews')
  @RequirePermissions('tasks.review')
  createReview(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body() createReviewDto: CreateReviewDto,
  ) {
    return this.tasksService.createReview(+id, user.id, createReviewDto);
  }

  @Get(':id/reviews')
  @RequirePermissions('tasks.view')
  getReviews(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
  ) {
    return this.tasksService.getTaskReviews(+id);
  }

  @Put(':id/assign-reviewer')
  @RequirePermissions('tasks.assign')
  assignReviewer(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @Body('reviewerId') reviewerId: number,
  ) {
    return this.tasksService.assignReviewer(+id, reviewerId);
  }

  @Get('by-status/:status')
  @RequirePermissions('tasks.view')
  getByStatus(
    @Param('status') status: string,
    @WorkspaceId() workspaceId: number,
    @Query('projectId') projectId?: string,
  ) {
    return this.tasksService.getTasksByStatus(status, projectId ? +projectId : undefined);
  }

  @Get(':id/history')
  @RequirePermissions('tasks.view')
  getHistory(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
  ) {
    return this.tasksService.getTaskHistory(+id);
  }

  @Post(':id/time-logs/start')
  // Allow timer start for assigned users (permission check in service)
  startTimer(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body() startTimerDto: StartTimerDto,
  ) {
    return this.tasksService.startTimer(user.id, +id, startTimerDto);
  }

  @Post(':id/time-logs/stop')
  // Allow timer stop for assigned users (permission check in service)
  stopTimer(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body() stopTimerDto: StopTimerDto,
  ) {
    return this.tasksService.stopTimer(user.id, +id, stopTimerDto);
  }

  @Post(':id/time-logs')
  // Allow manual time logs for assigned users (permission check in service)
  createTimeLog(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body() createTimeLogDto: CreateTimeLogDto,
  ) {
    return this.tasksService.createTimeLog(user.id, createTimeLogDto);
  }

  @Get(':id/time-logs')
  @RequirePermissions('time.view')
  getTimeLogs(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
  ) {
    return this.tasksService.getTaskTimeLogs(+id);
  }

  // ============================================
  // FILE ATTACHMENT ENDPOINTS
  // ============================================

  @Post(':id/attachments/upload')
  // Allow assigned users to upload attachments without tasks.edit permission
  // Permission check is done in the service
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (req, file, cb) => {
          const uploadPath = './uploads/task-attachments';
          // Create directory if it doesn't exist
          if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
          }
          cb(null, uploadPath);
        },
        filename: (req, file, cb) => {
          // Generate unique filename
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
        },
      }),
      limits: {
        fileSize: 10 * 1024 * 1024, // 10MB max file size
      },
    }),
  )
  uploadAttachmentAsAssigned(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    validateFileType(file);
    return this.tasksService.uploadAttachmentAsAssigned(+id, user.id, file);
  }

  @Post(':id/attachments')
  @RequirePermissions('tasks.edit')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (req, file, cb) => {
          const uploadPath = './uploads/task-attachments';
          // Create directory if it doesn't exist
          if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
          }
          cb(null, uploadPath);
        },
        filename: (req, file, cb) => {
          // Generate unique filename
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
        },
      }),
      limits: {
        fileSize: 10 * 1024 * 1024, // 10MB max file size
      },
    }),
  )
  uploadAttachment(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    validateFileType(file);
    return this.tasksService.uploadAttachment(+id, user.id, file);
  }

  @Get(':id/attachments')
  @RequirePermissions('tasks.view')
  getAttachments(
    @Param('id') id: string,
    @WorkspaceId() workspaceId: number,
  ) {
    return this.tasksService.getTaskAttachments(+id);
  }

  @Get('attachments/:attachmentId/download')
  @RequirePermissions('tasks.view')
  async downloadAttachment(
    @Param('attachmentId') attachmentId: string,
    @WorkspaceId() workspaceId: number,
    @Res({ passthrough: true }) res: Response,
  ) {
    const attachment = await this.tasksService.getAttachment(+attachmentId);
    
    // Check if file exists
    if (!fs.existsSync(attachment.filePath)) {
      throw new Error(`File not found: ${attachment.filePath}`);
    }

    // Set headers for binary content
    res.set({
      'Content-Type': attachment.mimeType || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(attachment.originalName)}"`,
      'Content-Length': attachment.fileSize.toString(),
    });

    // Stream file
    const fileStream = fs.createReadStream(attachment.filePath);
    return new StreamableFile(fileStream);
  }

  @Delete('attachments/:attachmentId')
  @RequirePermissions('tasks.delete')
  deleteAttachment(
    @Param('attachmentId') attachmentId: string,
    @WorkspaceId() workspaceId: number,
  ) {
    return this.tasksService.deleteAttachment(+attachmentId);
  }
}
