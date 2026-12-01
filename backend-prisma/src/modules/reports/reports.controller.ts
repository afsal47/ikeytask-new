import { Controller, Get, Param, Query, UseGuards, ParseIntPipe } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('reports')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('projects')
  @RequirePermissions('reports.view')
  getAllProjectsAnalysis(@WorkspaceId() workspaceId: number) {
    return this.reportsService.getAllProjectsAnalysis(workspaceId);
  }

  @Get('projects/:projectId')
  @RequirePermissions('reports.view')
  getProjectAnalysis(
    @Param('projectId') projectId: string,
    @WorkspaceId() workspaceId: number,
  ) {
    return this.reportsService.getProjectAnalysis(+projectId, workspaceId);
  }

  @Get('projects/:projectId/time')
  @RequirePermissions('reports.view')
  getTimeAnalysis(
    @Param('projectId') projectId: string,
    @WorkspaceId() workspaceId: number,
    @Query('period') period?: 'daily' | 'weekly' | 'monthly',
  ) {
    return this.reportsService.getTimeAnalysis(+projectId, workspaceId, period || 'daily');
  }

  @Get('projects/:projectId/tasks')
  @RequirePermissions('reports.view')
  getTaskTimeAnalysis(
    @Param('projectId', ParseIntPipe) projectId: number,
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('userId') userIdParam?: string,
  ) {
    // Check if user has reports.view permission - if yes, they see all tasks
    // Otherwise, they can only see their own tasks (task assignee)
    const hasReportsView = user?.roleDetails?.permissions?.includes('reports.view') || false;
    
    // If userId query param is provided and user has reports.view, use it
    // Otherwise, use current user's ID if they don't have reports.view
    let userId: number | null = null;
    if (userIdParam && hasReportsView) {
      userId = parseInt(userIdParam, 10);
    } else if (!hasReportsView) {
      userId = user?.id || null;
    }
    
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    
    return this.reportsService.getTaskTimeAnalysis(projectId, workspaceId, userId, start, end);
  }
}

