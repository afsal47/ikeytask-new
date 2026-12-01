import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Get project analysis for a specific project
   */
  async getProjectAnalysis(projectId: number, workspaceId: number) {
    // KNOWN GAP — SECURITY REGRESSION (matches Server behavior, not a recovery bug):
    // workspaceId scoping was dropped from this lookup in Server. A caller with
    // reports.view in their own workspace can pull analysis for a projectId belonging
    // to a different workspace by guessing/enumerating IDs. This looks like an
    // unintentional regression in Server, not a deliberate design change — preserved
    // to match production, strongly flagged for a deliberate fix decision, not
    // silently patched here.
    const project = await this.prisma.project.findFirst({
      where: { id: projectId },
      include: {
        creator: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                userName: true,
                email: true,
              },
            },
            projectRole: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!project) {
      throw new Error('Project not found');
    }

    // Get all tasks for this project
    const tasks = await this.prisma.task.findMany({
      where: {
        projectId,
      },
      include: {
        assignee: {
          select: {
            id: true,
            userName: true,
            email: true,
    },
        },
        timeLogs: {
          where: {
            isRunning: false,
            durationSeconds: { not: null },
          },
        },
      },
    });

    // Calculate statistics
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === 'Done').length;
    const inProgressTasks = tasks.filter((t) => t.status === 'In Progress').length;
    const scheduledTasks = tasks.filter((t) => t.status === 'Scheduled').length;
    const backlogTasks = tasks.filter((t) => t.status === 'Backlog').length;
    const inReviewTasks = tasks.filter((t) => t.status === 'In Review').length;
    const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

    // Calculate time statistics
    const totalTimeSeconds = tasks.reduce((sum, task) => {
      const taskTime = (task.timeLogs || []).reduce((taskSum, log) => {
        return taskSum + (log.durationSeconds || 0);
      }, 0);
      return sum + taskTime;
    }, 0);

    const totalTimeHours = totalTimeSeconds / 3600;
    const estimatedHours = tasks.reduce((sum, task) => sum + (task.estimatedHours || 0), 0);
    // Calculate actualHours from timeLogs to ensure consistency with totalTimeHours
    const actualHours = totalTimeHours;

    // Task status distribution
    const statusDistribution = {
      Scheduled: scheduledTasks,
      'In Progress': inProgressTasks,
      Done: completedTasks,
    };

    // Priority distribution
    const priorityDistribution = {
      High: tasks.filter((t) => t.priority === 'High').length,
      Medium: tasks.filter((t) => t.priority === 'Medium').length,
      Low: tasks.filter((t) => t.priority === 'Low').length,
      None: tasks.filter((t) => !t.priority || t.priority === 'None').length,
    };

    // Time spent per user
    const userTimeMap = new Map<number, { userName: string; hours: number; tasks: number }>();

    tasks.forEach((task) => {
      if (task.assignedTo) {
        const userId = task.assignedTo;
        const userName = task.assignee?.userName || 'Unknown';
        const taskTimeSeconds = (task.timeLogs || []).reduce(
          (sum, log) => sum + (log.durationSeconds || 0),
          0,
        );
        const taskTimeHours = taskTimeSeconds / 3600;

        if (userTimeMap.has(userId)) {
          const existing = userTimeMap.get(userId)!;
          existing.hours += taskTimeHours;
          existing.tasks += 1;
        } else {
          userTimeMap.set(userId, {
            userName,
            hours: taskTimeHours,
            tasks: 1,
          });
        }
      }
    });

    const timePerUser = Array.from(userTimeMap.values()).sort((a, b) => b.hours - a.hours);

    // Recent activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentTasks = tasks.filter((task) => {
      const updatedDate = task.completedDate || task.createdDate;
      return new Date(updatedDate) >= thirtyDaysAgo;
    });

    // Calculate project progress
    const daysSinceStart = project.startDate
      ? Math.floor((new Date().getTime() - new Date(project.startDate).getTime()) / (1000 * 60 * 60 * 24))
      : 0;
    const totalDays = project.endDate && project.startDate
      ? Math.floor((new Date(project.endDate).getTime() - new Date(project.startDate).getTime()) / (1000 * 60 * 60 * 24))
      : null;
    const progressPercentage = totalDays ? Math.min((daysSinceStart / totalDays) * 100, 100) : null;

    return {
      project: {
        id: project.id,
        projectName: project.projectName,
        description: project.description,
        status: project.status,
        startDate: project.startDate,
        endDate: project.endDate,
        createdDate: project.createdDate,
        creator: project.creator,
        members: project.members,
      },
      statistics: {
        totalTasks,
        completedTasks,
        inProgressTasks,
        backlogTasks,
        inReviewTasks,
        completionRate: Math.round(completionRate * 100) / 100,
        totalTimeHours: Math.round(totalTimeHours * 100) / 100,
        estimatedHours: Math.round(estimatedHours * 100) / 100,
        actualHours: Math.round(actualHours * 100) / 100,
        timeDifference: Math.round((actualHours - estimatedHours) * 100) / 100,
      },
      distributions: {
        status: statusDistribution,
        priority: priorityDistribution,
      },
      timeAnalysis: {
        timePerUser,
        totalTimeSeconds,
        totalTimeHours: Math.round(totalTimeHours * 100) / 100,
      },
      progress: {
        daysSinceStart,
        totalDays,
        progressPercentage: progressPercentage ? Math.round(progressPercentage * 100) / 100 : null,
        isOnTrack: progressPercentage ? completionRate >= progressPercentage : null,
      },
      recentActivity: {
        tasksUpdated: recentTasks.length,
        period: '30 days',
      },
    };
  }

  /**
   * Get overall analysis for all projects in tenant
   */
  async getAllProjectsAnalysis(workspaceId: number) {
    const projects = await this.prisma.project.findMany({
      where: { workspaceId },
      include: {
        tasks: {
          include: {
            timeLogs: {
              where: {
                isRunning: false,
                durationSeconds: { not: null },
              },
            },
          },
        },
        members: true,
      },
    });

    const totalProjects = projects.length;
    const activeProjects = projects.filter((p) => p.status === 'Active').length;
    const completedProjects = projects.filter((p) => p.status === 'Completed').length;
    const archivedProjects = projects.filter((p) => p.status === 'Archived').length;

    // Aggregate statistics across all projects
    let totalTasks = 0;
    let totalCompletedTasks = 0;
    let totalEstimatedHours = 0;
    let totalActualHours = 0;
    let totalTimeSeconds = 0;

    const projectAnalyses = projects.map((project) => {
      const projectTasks = project.tasks || [];
      const projectCompletedTasks = projectTasks.filter((t) => t.status === 'Done').length;
      const projectEstimatedHours = projectTasks.reduce((sum, t) => sum + (t.estimatedHours || 0), 0);
      const projectActualHours = projectTasks.reduce((sum, t) => sum + (t.actualHours || 0), 0);
      const projectTimeSeconds = projectTasks.reduce((sum, task) => {
        return sum + (task.timeLogs?.reduce((taskSum, log) => taskSum + (log.durationSeconds || 0), 0) || 0);
      }, 0);

      totalTasks += projectTasks.length;
      totalCompletedTasks += projectCompletedTasks;
      totalEstimatedHours += projectEstimatedHours;
      totalActualHours += projectActualHours;
      totalTimeSeconds += projectTimeSeconds;

      return {
        id: project.id,
        projectName: project.projectName,
        status: project.status,
        totalTasks: projectTasks.length,
        completedTasks: projectCompletedTasks,
        completionRate: projectTasks.length > 0 ? (projectCompletedTasks / projectTasks.length) * 100 : 0,
        estimatedHours: Math.round(projectEstimatedHours * 100) / 100,
        actualHours: Math.round(projectActualHours * 100) / 100,
        timeSpent: Math.round((projectTimeSeconds / 3600) * 100) / 100,
        membersCount: project.members?.length || 0,
      };
    });

    const overallCompletionRate = totalTasks > 0 ? (totalCompletedTasks / totalTasks) * 100 : 0;

    return {
      summary: {
        totalProjects,
        activeProjects,
        completedProjects,
        archivedProjects,
        totalTasks,
        totalCompletedTasks,
        overallCompletionRate: Math.round(overallCompletionRate * 100) / 100,
        totalEstimatedHours: Math.round(totalEstimatedHours * 100) / 100,
        totalActualHours: Math.round(totalActualHours * 100) / 100,
        totalTimeSpent: Math.round((totalTimeSeconds / 3600) * 100) / 100,
        timeDifference: Math.round((totalActualHours - totalEstimatedHours) * 100) / 100,
      },
      projects: projectAnalyses.sort((a, b) => b.timeSpent - a.timeSpent),
    };
  }

  /**
   * Get task-by-task time analysis with grades and date filtering
   */
  async getTaskTimeAnalysis(
    projectId: number,
    workspaceId: number,
    userId: number | null,
    startDate?: Date,
    endDate?: Date,
  ) {
    // KNOWN GAP — SECURITY REGRESSION (matches Server behavior, not a recovery bug):
    // workspaceId scoping was dropped from this lookup in Server. A caller with
    // reports.view in their own workspace can pull analysis for a projectId belonging
    // to a different workspace by guessing/enumerating IDs. This looks like an
    // unintentional regression in Server, not a deliberate design change — preserved
    // to match production, strongly flagged for a deliberate fix decision, not
    // silently patched here.
    const project = await this.prisma.project.findFirst({
      where: { id: projectId },
    });

    if (!project) {
      throw new Error('Project not found');
    }

    // Build where clause for date filtering
    const whereClause: any = {
      projectId,
      status: 'Done', // Only completed tasks
    };

    if (startDate || endDate) {
      whereClause.completedDate = {};
      if (startDate) {
        whereClause.completedDate.gte = startDate;
      }
      if (endDate) {
        whereClause.completedDate.lte = endDate;
      }
    }

    // If userId is provided (not null), filter to only tasks assigned to that user
    // If userId is null, user has admin permissions and sees all tasks
    if (userId !== null) {
      whereClause.assignedTo = userId;
    }

    // Get completed tasks with time data
    const tasks = await this.prisma.task.findMany({
      where: whereClause,
      include: {
        assignee: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        timeLogs: {
          where: {
            isRunning: false,
            durationSeconds: { not: null },
          },
        },
      },
      orderBy: {
        completedDate: 'desc',
      },
    });

    // Calculate task-by-task analysis
    const taskAnalysis = tasks.map((task) => {
      const estimatedHours = task.estimatedHours || 0;
      // Calculate actualHours from timeLogs to ensure consistency with task detail view
      // Only count completed logs with durationSeconds (matching task detail view filter)
      const taskTimeSeconds = (task.timeLogs || [])
        .filter(log => !log.isRunning && log.durationSeconds !== null && log.durationSeconds !== undefined)
        .reduce((sum, log) => sum + (log.durationSeconds || 0), 0);
      const actualHours = taskTimeSeconds / 3600; // Convert seconds to hours
      const difference = actualHours - estimatedHours;
      const differencePercent =
        estimatedHours > 0 ? Math.round((difference / estimatedHours) * 100) : 0;

      // Calculate grade if not already set
      let grade = (task as any).timeGrade;
      if (!grade && estimatedHours > 0 && actualHours > 0) {
        const efficiency = (estimatedHours / actualHours) * 100;
        if (efficiency >= 90) {
          grade = 'Excellent';
        } else if (efficiency >= 70) {
          grade = 'Good';
        } else if (efficiency >= 50) {
          grade = 'Fair';
        } else {
          grade = 'Poor';
        }
      } else if (!grade) {
        grade = 'No Estimate';
      }

      return {
        id: task.id,
        taskCode: task.taskCode,
        taskTitle: task.taskTitle,
        assignedTo: task.assignedTo,
        assignee: task.assignee,
        completedDate: task.completedDate,
        estimatedHours: Math.round(estimatedHours * 100) / 100,
        actualHours: Math.round(actualHours * 100) / 100,
        difference: Math.round(difference * 100) / 100,
        differencePercent,
        grade,
        status: task.status,
      };
    });

    // Calculate summary statistics
    const totalTasks = taskAnalysis.length;
    const excellentCount = taskAnalysis.filter((t) => t.grade === 'Excellent').length;
    const goodCount = taskAnalysis.filter((t) => t.grade === 'Good').length;
    const fairCount = taskAnalysis.filter((t) => t.grade === 'Fair').length;
    const poorCount = taskAnalysis.filter((t) => t.grade === 'Poor').length;
    const noEstimateCount = taskAnalysis.filter((t) => t.grade === 'No Estimate').length;

    const totalEstimatedHours = taskAnalysis.reduce((sum, t) => sum + t.estimatedHours, 0);
    const totalActualHours = taskAnalysis.reduce((sum, t) => sum + t.actualHours, 0);
    const totalDifference = totalActualHours - totalEstimatedHours;

    return {
      projectId,
      projectName: project.projectName,
      dateRange: {
        startDate: startDate || null,
        endDate: endDate || null,
      },
      summary: {
        totalTasks,
        excellentCount,
        goodCount,
        fairCount,
        poorCount,
        noEstimateCount,
        totalEstimatedHours: Math.round(totalEstimatedHours * 100) / 100,
        totalActualHours: Math.round(totalActualHours * 100) / 100,
        totalDifference: Math.round(totalDifference * 100) / 100,
        averageEfficiency:
          totalTasks > 0
            ? Math.round((totalEstimatedHours / totalActualHours) * 100 * 100) / 100
            : 0,
      },
      tasks: taskAnalysis,
    };
  }

  /**
   * Get time analysis for a project (daily/weekly/monthly breakdown)
   */
  async getTimeAnalysis(projectId: number, workspaceId: number, period: 'daily' | 'weekly' | 'monthly' = 'daily') {
    // KNOWN GAP — SECURITY REGRESSION (matches Server behavior, not a recovery bug):
    // workspaceId scoping was dropped from this lookup in Server. A caller with
    // reports.view in their own workspace can pull analysis for a projectId belonging
    // to a different workspace by guessing/enumerating IDs. This looks like an
    // unintentional regression in Server, not a deliberate design change — preserved
    // to match production, strongly flagged for a deliberate fix decision, not
    // silently patched here.
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, workspaceId: true, projectName: true },
    });

    if (!project) {
      throw new Error('Project not found');
    }

    // Get all time logs for this project
    const timeLogs = await this.prisma.timeLog.findMany({
      where: {
        task: {
          projectId,
        },
        isRunning: false,
        durationSeconds: { not: null },
      },
      include: {
        user: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        task: {
          select: {
            id: true,
            taskTitle: true,
          },
        },
      },
      orderBy: {
        startTime: 'asc',
      },
    });

    // Group by period
    const groupedData = new Map<string, { date: string; hours: number; logs: number }>();

    timeLogs.forEach((log) => {
      const date = new Date(log.startTime);
      let key: string;

      if (period === 'daily') {
        key = date.toISOString().split('T')[0]; // YYYY-MM-DD
      } else if (period === 'weekly') {
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay()); // Start of week (Sunday)
        key = `Week ${weekStart.toISOString().split('T')[0]}`;
      } else {
        // monthly
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`; // YYYY-MM
      }

      const hours = (log.durationSeconds || 0) / 3600;

      if (groupedData.has(key)) {
        const existing = groupedData.get(key)!;
        existing.hours += hours;
        existing.logs += 1;
      } else {
        groupedData.set(key, {
          date: key,
          hours: hours,
          logs: 1,
        });
      }
    });

    const timeBreakdown = Array.from(groupedData.values())
      .map((item) => ({
        period: item.date,
        hours: Math.round(item.hours * 100) / 100,
        logs: item.logs,
      }))
      .sort((a, b) => a.period.localeCompare(b.period));

    return {
      projectId,
      projectName: project.projectName,
      period,
      totalLogs: timeLogs.length,
      totalHours: Math.round((timeLogs.reduce((sum, log) => sum + (log.durationSeconds || 0), 0) / 3600) * 100) / 100,
      breakdown: timeBreakdown,
    };
  }
}
