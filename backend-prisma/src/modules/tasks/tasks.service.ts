import { Injectable, NotFoundException, ForbiddenException, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateTaskStatusDto, TaskStatus } from './dto/update-task-status.dto';
import { CreateTimeLogDto } from './dto/create-time-log.dto';
import { StartTimerDto } from './dto/start-timer.dto';
import { StopTimerDto } from './dto/stop-timer.dto';
import { ShiftsService } from '../shifts/shifts.service';
import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';

const unlinkAsync = promisify(fs.unlink);
const mkdirAsync = promisify(fs.mkdir);

const ALLOWED_TASK_STATUSES = ['Scheduled', 'In Progress', 'Done'];

@Injectable()
export class TasksService {
  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => ShiftsService))
    private shiftsService: ShiftsService,
  ) {}

  private sanitizeStatus(status: string | undefined | null): string {
    if (!status) return 'Scheduled';
    if (ALLOWED_TASK_STATUSES.includes(status)) return status;
    return 'Done';
  }

  private async generateTaskCode(retryCount: number = 0): Promise<string> {
    try {
      // If too many retries, use timestamp-based unique code
      if (retryCount >= 3) {
        const timestamp = Date.now().toString();
        const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        return `T-${timestamp.slice(-8)}-${random}`;
      }

      // Get the max task code for this tenant
      const maxTask = await this.prisma.task.findFirst({
        where: {},
        orderBy: { taskCode: 'desc' },
        select: { taskCode: true },
      });

      let codeNumber = 1;
      
      if (maxTask && maxTask.taskCode) {
        // Extract number from existing code (e.g., "T-001" -> 1)
        const match = maxTask.taskCode.match(/T-(\d+)/);
        if (match) {
          codeNumber = parseInt(match[1], 10) + 1 + retryCount;
        } else {
          // If format doesn't match, get count instead
          const taskCount = await this.prisma.task.count({
            where: {},
          });
          codeNumber = taskCount + 1 + retryCount;
        }
      } else {
        // No existing tasks, start from 1 + retryCount
        codeNumber = 1 + retryCount;
      }

      // Generate code like T-001, T-002, etc.
      const taskCode = `T-${codeNumber.toString().padStart(3, '0')}`;
      
      // Double-check if this code exists (race condition protection)
      const existingTask = await this.prisma.task.findFirst({
        where: { 
          taskCode 
        },
      });
      
      if (existingTask) {
        // If exists, try next number with incremented retry count
        return this.generateTaskCode(retryCount + 1);
      }
      
      return taskCode;
    } catch (error) {
      console.error('Error generating task code:', error);
      // Fallback to timestamp-based code if generation fails
      const timestamp = Date.now().toString();
      const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
      return `T-${timestamp.slice(-8)}-${random}`;
    }
  }

  async create(userId: number, createTaskDto: CreateTaskDto) {
    const { subtasks, ...taskData } = createTaskDto as any;
    
    // Get project to get workspaceId (do this once, outside retry loop)
    const project = await this.prisma.project.findUnique({
      where: { id: taskData.projectId },
      select: { workspaceId: true },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // Calculate next occurrence if recurring (do this once)
    let nextOccurrence = null;
    if (taskData.isRecurring && taskData.recurrenceType) {
      nextOccurrence = this.calculateNextOccurrence(
        taskData.recurrenceType,
        taskData.recurrenceConfig,
        taskData.dueDate
      );
    }

    // Retry loop for handling task code collisions
    let retryCount = 0;
    const maxRetries = 5;
    
    while (retryCount < maxRetries) {
      try {
        // Generate unique task code
        const taskCode = await this.generateTaskCode(retryCount);
        
        const createdTask = await this.prisma.task.create({
        data: {          workspaceId: project.workspaceId,
          projectId: taskData.projectId,
          assignedTo: taskData.assignedTo,
          assignedBy: userId,
          taskCode,
          taskTitle: taskData.taskTitle,
          taskDescription: taskData.taskDescription,
          taskType: taskData.taskType,
          priority: taskData.priority,
          status: this.sanitizeStatus(taskData.status),
          dueDate: taskData.dueDate ? new Date(taskData.dueDate) : null,
          startDate: taskData.startDate ? new Date(taskData.startDate) : null,
          estimatedHours: taskData.estimatedHours,
          isRecurring: taskData.isRecurring || false,
          recurrenceType: taskData.recurrenceType,
          recurrenceConfig: taskData.recurrenceConfig,
          nextOccurrence,
          subtasks: subtasks && subtasks.length > 0 ? {
            create: subtasks.map((subtask: any, index: number) => ({
              name: subtask.name,
              isCompleted: subtask.isCompleted || false,
              displayOrder: index,
            })),
          } : undefined,
        },
        include: {
          assignee: {
            select: {
              id: true,
              userName: true,
              email: true,
            },
          },
          creator: {
            select: {
              id: true,
              userName: true,
              email: true,
            },
          },
          project: {
            select: {
              id: true,
              projectName: true,
            },
          },
          subtasks: {
            orderBy: {
              displayOrder: 'asc',
            },
          },
        },
      });

        return createdTask;
      } catch (error: any) {
        // Handle unique constraint violation for taskCode (race condition)
        if (error?.code === 'P2002' && error?.meta?.target?.includes('taskCode')) {
          retryCount++;
          console.warn(`Task code collision detected (attempt ${retryCount}/${maxRetries}), retrying with new code...`);
          
          if (retryCount >= maxRetries) {
            console.error(`Failed to create task after ${maxRetries} retries due to task code collisions`);
            // Use timestamp-based code as final fallback
            const timestamp = Date.now().toString();
            const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
            const fallbackCode = `T-${timestamp.slice(-8)}-${random}`;
            
            try {
              const createdTask = await this.prisma.task.create({
                data: {                  workspaceId: project.workspaceId,
                  projectId: taskData.projectId,
                  assignedTo: taskData.assignedTo,
                  assignedBy: userId,
                  taskCode: fallbackCode,
                  taskTitle: taskData.taskTitle,
                  taskDescription: taskData.taskDescription,
                  taskType: taskData.taskType,
                  priority: taskData.priority,
                  status: this.sanitizeStatus(taskData.status),
                  dueDate: taskData.dueDate ? new Date(taskData.dueDate) : null,
                  startDate: taskData.startDate ? new Date(taskData.startDate) : null,
                  estimatedHours: taskData.estimatedHours,
                  isRecurring: taskData.isRecurring || false,
                  recurrenceType: taskData.recurrenceType,
                  recurrenceConfig: taskData.recurrenceConfig,
                  nextOccurrence,
                  subtasks: subtasks && subtasks.length > 0 ? {
                    create: subtasks.map((subtask: any, index: number) => ({
                      name: subtask.name,
                      isCompleted: subtask.isCompleted || false,
                      displayOrder: index,
                    })),
                  } : undefined,
                },
                include: {
                  assignee: {
                    select: {
                      id: true,
                      userName: true,
                      email: true,
                    },
                  },
                  creator: {
                    select: {
                      id: true,
                      userName: true,
                      email: true,
                    },
                  },
                  project: {
                    select: {
                      id: true,
                      projectName: true,
                    },
                  },
                  subtasks: {
                    orderBy: {
                      displayOrder: 'asc',
                    },
                  },
                },
              });
              return createdTask;
            } catch (finalError) {
              console.error('Even fallback code failed:', finalError);
              throw new Error('Failed to create task. Please try again.');
            }
          }
          // Continue loop to retry with incremented retryCount
          continue;
        }
        // For any other error, throw immediately
        console.error('Error creating task:', error);
        throw error;
      }
    }
    
    // This should never be reached, but TypeScript needs it
    throw new Error('Failed to create task after maximum retries');
  }

  async findAll(projectId?: number, userId?: number) {
    const where: any = {};
    
    if (projectId) {
      where.projectId = projectId;
    }

    // If userId is provided, check if user can see all tasks (workspace owner,
    // Manager/Admin project role, or tasks.view permission via their project role)
    // Non-admin users should see tasks assigned to them OR tasks they created
    if (userId && projectId) {
      // Get project to get workspaceId
      const project = await this.prisma.project.findUnique({
        where: { id: projectId },
        select: { workspaceId: true },
      });

      if (project) {
        const workspace = await this.prisma.workspace.findUnique({
          where: { id: project.workspaceId },
          select: { ownerId: true },
        });

        const projectMember = await this.prisma.projectMember.findFirst({
          where: {
            userId,
            projectId,
            status: 'Active',
          },
          include: {
            projectRole: {
              include: {
                projectRolePermissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        });

        const rolePermissionCodes = projectMember?.projectRole?.projectRolePermissions?.map((prp) => prp.permission.code) || [];

        const canSeeAllTasks =
          workspace?.ownerId === userId ||
          projectMember?.projectRole?.name === 'Manager' ||
          projectMember?.projectRole?.name === 'Admin' ||
          rolePermissionCodes.includes('tasks.view');

        // If user cannot see all tasks, filter by assignedTo OR created by them
        if (!canSeeAllTasks) {
          where.OR = [
            { assignedTo: userId },
            { assignedBy: userId },
          ];
          console.log(`[TasksService.findAll] Non-admin user ${userId} - filtering tasks by assignedTo OR assignedBy`);
        } else {
          console.log(`[TasksService.findAll] Admin/Manager user ${userId} - showing all tasks`);
        }
        // If admin/manager, no additional filter - they see all tasks
      } else {
        console.log(`[TasksService.findAll] Project ${projectId} not found`);
      }
    } else {
      console.log(`[TasksService.findAll] No userId or projectId provided - showing all tasks`);
    }

    const tasks = await this.prisma.task.findMany({
      where,
      include: {
        assignee: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        creator: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        project: {
          select: {
            id: true,
            projectName: true,
          },
        },
        subtasks: {
          orderBy: {
            displayOrder: 'asc',
          },
        },
        _count: {
          select: {
            comments: true,
          },
        },
      },
      orderBy: {
        createdDate: 'desc',
      },
    });

    return tasks.map((task) => ({ ...task, status: this.sanitizeStatus(task.status) }));
  }

  /**
   * Get all tasks assigned to the current user across all projects in the workspace
   * This is used for the "My Work" view for users without project view permissions
   * 
   * Note: We query tasks from the specified workspace. However, if the user has tasks
   * in other workspaces they're a member of, we should also include those.
   * For now, we'll query from the active workspace, but log warnings if tasks exist elsewhere.
   */
  async findMyWorkTasks(workspaceId: number, userId: number) {
    console.log(`[TasksService.findMyWorkTasks] Finding tasks for workspaceId: ${workspaceId}, userId: ${userId}`);
    
    // First, verify the workspaceId and userId are valid
    if (!workspaceId || !userId) {
      console.error(`[TasksService.findMyWorkTasks] Invalid parameters - workspaceId: ${workspaceId}, userId: ${userId}`);
      return [];
    }

    // Debug: First check if there are any tasks assigned to this user at all
    const allUserTasks = await this.prisma.task.findMany({
      where: { assignedTo: userId },
      select: { 
        id: true, 
        workspaceId: true, 
        assignedTo: true, 
        taskTitle: true,
        projectId: true 
      },
    });
    console.log(`[TasksService.findMyWorkTasks] Debug: Found ${allUserTasks.length} total tasks assigned to user ${userId} across all workspaces`);
    if (allUserTasks.length > 0) {
      console.log(`[TasksService.findMyWorkTasks] Debug: Task workspaceIds:`, allUserTasks.map(t => ({ 
        taskId: t.id, 
        taskTitle: t.taskTitle, 
        taskWorkspaceId: t.workspaceId, 
        queryWorkspaceId: workspaceId,
        match: t.workspaceId === workspaceId 
      })));
    }

    // Get all workspaces the user is a member of (owned + derived from active project memberships)
    const ownedWorkspaces = await this.prisma.workspace.findMany({
      where: { ownerId: userId },
      select: { id: true },
    });
    const memberProjects = await this.prisma.projectMember.findMany({
      where: { userId, status: 'Active' },
      select: { project: { select: { workspaceId: true } } },
    });
    const userWorkspaceIds = Array.from(new Set([
      ...ownedWorkspaces.map((w) => w.id),
      ...memberProjects.map((pm) => pm.project.workspaceId),
    ]));
    console.log(`[TasksService.findMyWorkTasks] User ${userId} is a member of workspaces: ${userWorkspaceIds.join(', ')}`);
    console.log(`[TasksService.findMyWorkTasks] Active workspaceId: ${workspaceId}`);

    // Query tasks assigned to the user from ALL workspaces they're a member of
    // This ensures "My Work" shows all tasks regardless of which workspace they're in
    const tasks = await this.prisma.task.findMany({
      where: {
        workspaceId: { in: userWorkspaceIds.length > 0 ? userWorkspaceIds : [workspaceId] }, // Query from all user's workspaces
        assignedTo: userId,
      },
      include: {
        assignee: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        creator: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        project: {
          select: {
            id: true,
            projectName: true,
          },
        },
        subtasks: {
          orderBy: {
            displayOrder: 'asc',
          },
        },
        _count: {
          select: {
            comments: true,
          },
        },
      },
      orderBy: {
        createdDate: 'desc',
      },
    });

    console.log(`[TasksService.findMyWorkTasks] Found ${tasks.length} tasks for user ${userId} in workspace ${workspaceId}`);
    
    // If no tasks found but user has tasks in other workspaces, log a warning
    if (tasks.length === 0 && allUserTasks.length > 0) {
      const taskWorkspaceIds = [...new Set(allUserTasks.map(t => t.workspaceId))];
      console.warn(`[TasksService.findMyWorkTasks] WARNING: User ${userId} has ${allUserTasks.length} tasks but none in workspace ${workspaceId}. Task workspaces: ${taskWorkspaceIds.join(', ')}`);
      console.warn(`[TasksService.findMyWorkTasks] This suggests a workspace mismatch. Task is in workspace(s): ${taskWorkspaceIds.join(', ')}, but querying workspace: ${workspaceId}`);
      
      // If user has tasks in other workspaces, maybe we should return tasks from the workspace where the task actually is
      // But for now, we'll stick to the active workspace to maintain consistency
      // The user should switch to the correct workspace to see their tasks
    }

    // Additional debug: Check the actual task in the database
    if (tasks.length === 0) {
      const directTaskCheck = await this.prisma.task.findFirst({
        where: { assignedTo: userId },
        select: { id: true, workspaceId: true, assignedTo: true, taskTitle: true, projectId: true },
      });
      if (directTaskCheck) {
        console.log(`[TasksService.findMyWorkTasks] Found a task assigned to user ${userId}:`, directTaskCheck);
        console.log(`[TasksService.findMyWorkTasks] Task workspaceId: ${directTaskCheck.workspaceId}, Query workspaceId: ${workspaceId}, Match: ${directTaskCheck.workspaceId === workspaceId}`);
      }
    }

    return tasks;
  }

  async findOne(id: number) {
    const task = await this.prisma.task.findFirst({
      where: { id },
      include: {
        assignee: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        creator: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        reviewer: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        project: {
          select: {
            id: true,
            projectName: true,
          },
        },
        subtasks: {
          orderBy: {
            displayOrder: 'asc',
          },
        },
        reviews: {
          include: {
            reviewer: {
              select: {
                id: true,
                userName: true,
                email: true,
              },
            },
          },
          orderBy: {
            createdDate: 'desc',
          },
        },
        comments: {
          include: {
            user: {
              select: {
                id: true,
                userName: true,
                email: true,
              },
            },
          },
          orderBy: {
            createdDate: 'desc',
          },
        },
        blockedBy: {
          include: {
            blockingTask: {
              select: {
                id: true,
                taskTitle: true,
                status: true,
              },
            },
          },
        },
        blocking: {
          include: {
            blockedTask: {
              select: {
                id: true,
                taskTitle: true,
                status: true,
              },
            },
          },
        },
      },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    return { ...task, status: this.sanitizeStatus(task.status) };
  }

  private getComparableValue(value: any): string {
    if (value === null || value === undefined) {
      return '';
    }
    if (value instanceof Date) {
      return value.toISOString();
    }
    return String(value);
  }

  async update(id: number, updateTaskDto: UpdateTaskDto, userId?: number) {
    const task = await this.prisma.task.findFirst({
      where: { id },
      include: {
        project: {
          include: {
            members: {
              where: {
                userId: userId,
                status: 'Active',
              },
              include: {
                projectRole: true,
              },
            },
          },
        },
      },
    });

    if (!task) {
      throw new ForbiddenException('You do not have access to this task');
    }

    if (!userId) {
      throw new ForbiddenException('User ID is required');
    }

    // Note: The controller already checks for 'tasks.edit' permission
    // If the user reaches here, they have tasks.edit permission (admin/manager)
    // Therefore, they can edit all fields regardless of assignment
    
    // The restriction for assigned users (status-only) should be handled at a different endpoint
    // or by the frontend, not here, because admins/managers should always be able to edit everything
    
    const { subtasks, ...taskData } = updateTaskDto as any;

    const updateData: any = { ...taskData };

    if (taskData.status !== undefined) {
      updateData.status = this.sanitizeStatus(taskData.status);
    }

    if (taskData.dueDate) {
      updateData.dueDate = new Date(taskData.dueDate);
    }

    if (taskData.status === 'Done' && !task.completedDate) {
      updateData.completedDate = new Date();
    }

    // Handle subtasks update
    if (subtasks !== undefined) {
      // Delete existing subtasks and create new ones
      await this.prisma.subtask.deleteMany({
        where: { taskId: id },
      });

      if (subtasks && subtasks.length > 0) {
        updateData.subtasks = {
          create: subtasks.map((subtask: any, index: number) => ({
            name: subtask.name,
            isCompleted: subtask.isCompleted || false,
            displayOrder: index,
          })),
        };
      }
    }

    // Use transaction to update task and create history entries
    return this.prisma.$transaction(async (tx) => {
      // Create history entries for changed fields
      const historyEntries = [];
      const fieldsToTrack = ['status', 'taskType', 'priority', 'assignedTo', 'dueDate', 'startDate', 'estimatedHours'];
      
      console.log('=== HISTORY TRACKING DEBUG ===');
      console.log('Task ID:', id);
      console.log('User ID:', userId);
      console.log('Update Data:', taskData);
      
      for (const field of fieldsToTrack) {
        if (taskData[field] !== undefined) {
          // Convert values to comparable format
          const oldValue = this.getComparableValue(task[field]);
          const newValue = this.getComparableValue(taskData[field]);
          
          console.log(`Field: ${field} | Old: "${oldValue}" | New: "${newValue}" | Changed: ${oldValue !== newValue}`);
          
          // Only create history if values actually changed
          if (oldValue !== newValue) {
            historyEntries.push(
              tx.taskHistory.create({
                data: {                  workspaceId: task.workspaceId,
                  taskId: id,
                  fieldChanged: field,
                  oldValue: oldValue || 'none',
                  newValue: newValue || 'none',
                  changedBy: userId || task.assignedBy,
                },
              })
            );
          }
        }
      }

      console.log('History entries to create:', historyEntries.length);

      // Execute history creation
      if (historyEntries.length > 0) {
        await Promise.all(historyEntries);
        console.log('History entries created successfully');
      }

      // Update the task
      const updatedTask = await tx.task.update({
        where: { id },
        data: updateData,
        include: {
          subtasks: {
            orderBy: {
              displayOrder: 'asc',
            },
          },
        },
      });

      return updatedTask;
    });
  }

  async remove(id: number, userId?: number) {
    const task = await this.prisma.task.findFirst({
      where: { id },
      select: { id: true, projectId: true, workspaceId: true },
    });

    // Preserve Old's existing quirk of using ForbiddenException (not NotFoundException)
    // for the not-found case — matches Server, don't "fix" it.
    if (!task) {
      throw new ForbiddenException('You do not have access to this task');
    }

    if (!userId) {
      throw new ForbiddenException('User not authenticated');
    }

    const workspace = await this.prisma.workspace.findUnique({
      where: { id: task.workspaceId },
      select: { ownerId: true },
    });

    if (workspace?.ownerId !== userId) {
      const projectMember = await this.prisma.projectMember.findFirst({
        where: {
          userId,
          projectId: task.projectId,
          status: 'Active',
        },
        include: {
          projectRole: {
            include: {
              projectRolePermissions: {
                include: {
                  permission: true,
                },
              },
            },
          },
        },
      });

      const rolePermissionCodes = projectMember?.projectRole?.projectRolePermissions?.map((prp) => prp.permission.code) || [];

      if (!rolePermissionCodes.includes('tasks.delete')) {
        throw new ForbiddenException('Missing required permissions: tasks.delete');
      }
    }

    return this.prisma.task.delete({
      where: { id },
    });
  }

  async addComment(taskId: number, userId: number, commentText: string) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId },
      include: {
        project: {
          include: {
            members: {
              where: {
                userId: userId,
                status: 'Active',
              },
            },
          },
        },
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    // Check if user is assigned to the task or is a project member
    const isAssignedUser = task.assignedTo === userId;
    const isProjectMember = task.project.members?.some((m) => m.userId === userId);

    if (!isAssignedUser && !isProjectMember) {
      throw new ForbiddenException('You can only add comments to tasks assigned to you or tasks in projects you are a member of');
    }

    if (!task) {
      throw new ForbiddenException('You do not have access to this task');
    }

    return this.prisma.taskComment.create({
      data: {        workspaceId: task.workspaceId,
        taskId,
        userId,
        commentText,
      },
      include: {
        user: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
      },
    });
  }

  async updateTaskStatus(
    taskId: number,
    userId: number,
    updateStatusDto: UpdateTaskStatusDto,
  ) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${taskId} not found`);
    }

    // Check if user is assigned to the task
    const isAssignedUser = task.assignedTo === userId;
    
    // If user is not assigned, they need tasks.edit permission (checked at controller level)
    // If user is assigned, they can update status without tasks.edit permission
    // This allows assigned users to update status while admins can use the main update endpoint

    // Validate status transition
    const validTransitions = this.getValidStatusTransitions(task.status);
    if (!validTransitions.includes(updateStatusDto.status)) {
      throw new BadRequestException(
        `Cannot transition from ${task.status} to ${updateStatusDto.status}`,
      );
    }

    // Start a transaction to update task and add history
    return this.prisma.$transaction(async (tx) => {
      // Calculate time grade if task is being marked as Done
      let timeGrade: string | null = null;
      if (updateStatusDto.status === TaskStatus.DONE) {
        // Get time logs to calculate actual hours from completed logs
        const timeLogsRaw = await tx.timeLog.findMany({
          where: {
            taskId,
                        isRunning: false,
          },
        });
        
        // Filter to only logs with durationSeconds (Prisma doesn't support { not: null } for Int)
        const timeLogs = timeLogsRaw.filter(log => log.durationSeconds !== null && log.durationSeconds !== undefined);
        
        // Calculate actual hours from timeLogs
        const actualHoursFromLogs = timeLogs.reduce(
          (sum, log) => sum + (log.durationSeconds || 0),
          0,
        ) / 3600; // Convert seconds to hours
        
        const estimatedHours = task.estimatedHours || 0;
        
        if (estimatedHours > 0 && actualHoursFromLogs > 0) {
          const efficiency = (estimatedHours / actualHoursFromLogs) * 100;
          
          if (efficiency >= 90) {
            timeGrade = 'Excellent';
          } else if (efficiency >= 70) {
            timeGrade = 'Good';
          } else if (efficiency >= 50) {
            timeGrade = 'Fair';
          } else {
            timeGrade = 'Poor';
          }
        } else {
          timeGrade = 'No Estimate';
        }
      }

      // Update task status
      const updatedTask = await tx.task.update({
        where: { id: taskId },
        data: {
          status: updateStatusDto.status,
          progressPercent: updateStatusDto.progressPercent,
          completedDate:
            updateStatusDto.status === TaskStatus.DONE ? new Date() : task.completedDate,
          timeGrade: timeGrade !== null ? timeGrade : task.timeGrade, // Only update if calculated, otherwise keep existing
        },
      });

      // Add to task history
      await tx.taskHistory.create({
        data: {          workspaceId: task.workspaceId,
          taskId,
          fieldChanged: 'status',
          oldValue: task.status,
          newValue: updateStatusDto.status,
          changedBy: userId,
        },
      });

      // Add comment if provided
      if (updateStatusDto.comment) {
        await tx.taskComment.create({
          data: {            workspaceId: task.workspaceId,
            taskId,
            userId,
            commentText: `Status changed: ${updateStatusDto.comment}`,
          },
        });
      }

      return updatedTask;
    });
  }

  async createReview(
    taskId: number,
    reviewerId: number,
    createReviewDto: CreateReviewDto,
  ) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${taskId} not found`);
    }

    if (task.status !== TaskStatus.IN_PROGRESS && task.status !== TaskStatus.DONE) {
      throw new BadRequestException('Task must be In Progress or Done to create a review');
    }

    return this.prisma.$transaction(async (tx) => {
      // Create the review
      const review = await tx.taskReview.create({
        data: {          workspaceId: task.workspaceId,
          taskId,
          reviewerId,
          ...createReviewDto,
        },
        include: {
          reviewer: {
            select: {
              id: true,
              userName: true,
              email: true,
            },
          },
        },
      });

      // Update task with review information
      await tx.task.update({
        where: { id: taskId },
        data: {
          reviewerId,
          reviewStatus: createReviewDto.reviewStatus,
          reviewNotes: createReviewDto.reviewNotes,
          reviewEndDate: new Date(),
        },
      });

      // Add to task history
      await tx.taskHistory.create({
        data: {          workspaceId: task.workspaceId,
          taskId,
          fieldChanged: 'review',
          oldValue: 'Pending',
          newValue: createReviewDto.reviewStatus,
          changedBy: reviewerId,
        },
      });

      return review;
    });
  }

  async getTaskReviews(taskId: number) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${taskId} not found`);
    }

    return this.prisma.taskReview.findMany({
      where: { taskId },
      include: {
        reviewer: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdDate: 'desc',
      },
    });
  }

  async assignReviewer(taskId: number, reviewerId: number) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${taskId} not found`);
    }

    return this.prisma.task.update({
      where: { id: taskId },
      data: {
        reviewerId,
        reviewStartDate: new Date(),
        reviewStatus: 'Pending',
      },
      include: {
        reviewer: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
      },
    });
  }

  async getTasksByStatus(status: string, projectId?: number) {
    const where: any = { status };
    
    if (projectId) {
      where.projectId = projectId;
    }

    return this.prisma.task.findMany({
      where,
      include: {
        assignee: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        reviewer: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
        project: {
          select: {
            id: true,
            projectName: true,
          },
        },
      },
      orderBy: {
        priority: 'asc',
      },
    });
  }

  async getTaskHistory(taskId: number) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${taskId} not found`);
    }

    return this.prisma.taskHistory.findMany({
      where: { taskId },
      include: {
        user: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
      },
      orderBy: {
        changedDate: 'desc',
      },
    });
  }

  async createTimeLog(
        userId: number,
    createTimeLogDto: CreateTimeLogDto,
  ) {
    // Verify task exists and belongs to tenant
    const task = await this.prisma.task.findFirst({
      where: { id: createTimeLogDto.taskId },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${createTimeLogDto.taskId} not found`);
    }

    // Check if user is assigned to the task
    const isAssignedUser = task.assignedTo === userId;

    if (!isAssignedUser) {
      throw new ForbiddenException('You can only log time for tasks assigned to you');
    }

    // For manual time entry, use logDate as startTime and calculate endTime
    const logDate = new Date(createTimeLogDto.logDate);
    const durationSeconds = Math.floor(createTimeLogDto.hoursSpent * 3600);
    const endTime = new Date(logDate.getTime() + durationSeconds * 1000);

    // Create time log entry
    const timeLog = await this.prisma.timeLog.create({
      data: {        workspaceId: task.workspaceId,
        taskId: createTimeLogDto.taskId,
        userId,
        description: createTimeLogDto.description || 'Manual time entry',
        startTime: logDate,
        endTime: endTime,
        durationSeconds: durationSeconds,
        isRunning: false,
      },
      include: {
        user: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
      },
    });

    // Update task's actualHours
    await this.prisma.task.update({
      where: { id: createTimeLogDto.taskId },
      data: {
        actualHours: {
          increment: createTimeLogDto.hoursSpent,
        },
      },
    });

    return timeLog;
  }

  /**
   * Check and auto-stop any running timers that are outside shift hours
   * This is called when starting/stopping timers to ensure timers don't run past shift end time
   */
  async checkAndStopExpiredTimers(
        userId: number,
    workspaceId: number,
  ): Promise<void> {
    // Find all running timers for this user
    const runningTimers = await this.prisma.timeLog.findMany({
      where: {
        userId,
                isRunning: true,
      },
    });

    if (runningTimers.length === 0) {
      return; // No running timers
    }

    // Check each running timer
    for (const timer of runningTimers) {
      try {
        // Check if current time is within shift hours
        const isWithinShift = await this.shiftsService.isWithinShiftHours(
                    userId,
          workspaceId,
        );

        if (!isWithinShift) {
          // Shift has ended, auto-stop this timer
          const now = new Date();
          const durationSeconds = Math.floor(
            (now.getTime() - timer.startTime.getTime()) / 1000,
          );

          // Stop the timer
          await this.prisma.timeLog.update({
            where: { id: timer.id },
            data: {
              endTime: now,
              durationSeconds,
              isRunning: false,
            },
          });

          // Update task's actualHours
          const hoursSpent = durationSeconds / 3600;
          await this.prisma.task.update({
            where: { id: timer.taskId },
            data: {
              actualHours: {
                increment: hoursSpent,
              },
            },
          });

          console.log(
            `Auto-stopped timer ${timer.id} for user ${userId} - shift ended`,
          );
        }
      } catch (error: any) {
        // If shift validation fails (e.g., no shift assigned), don't auto-stop
        // This maintains backward compatibility
        console.warn(
          `Could not check shift for timer ${timer.id}:`,
          error?.message || 'Unknown error',
        );
      }
    }
  }

  async startTimer(
        userId: number,
    taskId: number,
    startTimerDto: StartTimerDto,
  ) {
    // Verify task exists and belongs to tenant
    const task = await this.prisma.task.findFirst({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${taskId} not found`);
    }

    // Check if user is assigned to the task
    const isAssignedUser = task.assignedTo === userId;

    if (!isAssignedUser) {
      throw new ForbiddenException('You can only start timer for tasks assigned to you');
    }

    // NEW: Check shift restrictions before starting timer
    try {
      const shiftValidation = await this.shiftsService.validateTimerStart(
                userId,
        task.workspaceId,
      );

      if (!shiftValidation.valid) {
        throw new ForbiddenException(shiftValidation.reason || 'Timer cannot be started outside shift hours');
      }
    } catch (error) {
      // If shift validation fails, throw the error
      if (error instanceof ForbiddenException) {
        throw error;
      }
      // If shift service is not available or user has no shift, allow timer (flexible mode)
      // This ensures backward compatibility - existing functionality still works
      // You can make this strict by uncommenting the line below:
      // throw new ForbiddenException('Shift validation failed. Please contact administrator.');
    }

    // NEW: Auto-stop any running timers that are outside shift hours
    await this.checkAndStopExpiredTimers(userId, task.workspaceId);

    // Check for existing running timer for this user (globally)
    const existingRunningTimer = await this.prisma.timeLog.findFirst({
      where: {
        userId,
                isRunning: true,
      },
    });

    // Auto-stop timer if it's been running for more than 8 hours
    if (existingRunningTimer) {
      const hoursRunning = (new Date().getTime() - existingRunningTimer.startTime.getTime()) / (1000 * 60 * 60);
      
      if (hoursRunning >= 8) {
        // Auto-stop the stale timer
        const durationSeconds = Math.floor((new Date().getTime() - existingRunningTimer.startTime.getTime()) / 1000);
        
        await this.prisma.timeLog.update({
          where: { id: existingRunningTimer.id },
          data: {
            endTime: new Date(),
            durationSeconds,
            isRunning: false,
          },
        });

        // Update task's actualHours
        const hoursSpent = durationSeconds / 3600;
        await this.prisma.task.update({
          where: { id: existingRunningTimer.taskId },
          data: {
            actualHours: {
              increment: hoursSpent,
            },
          },
        });
      } else {
        // Another timer is running, throw error
        throw new BadRequestException('You already have a timer running. Please stop it first.');
      }
    }

    // Use transaction to ensure atomicity: update status and create timer
    return this.prisma.$transaction(async (tx) => {
      // If status is not "In Progress", update it to "In Progress"
      if (task.status !== 'In Progress') {
        // Update task status
        await tx.task.update({
          where: { id: taskId },
          data: {
            status: 'In Progress',
          },
        });

        // Create history entry for status change
        await tx.taskHistory.create({
          data: {            workspaceId: task.workspaceId,
            taskId,
            fieldChanged: 'status',
            oldValue: task.status,
            newValue: 'In Progress',
            changedBy: userId,
          },
        });
      }

      // Create new running timer
      const timeLog = await tx.timeLog.create({
        data: {          workspaceId: task.workspaceId,
          taskId,
          userId,
          description: startTimerDto.description || 'Timer session',
          startTime: new Date(),
          endTime: null,
          durationSeconds: null,
          isRunning: true,
        },
        include: {
          user: {
            select: {
              id: true,
              userName: true,
              email: true,
            },
          },
        },
      });

      return timeLog;
    });
  }

  async stopTimer(
        userId: number,
    taskId: number,
    stopTimerDto: StopTimerDto,
  ) {
    // NEW: Auto-stop any running timers that are outside shift hours
    const task = await this.prisma.task.findFirst({
      where: { id: taskId },
    });
    if (task) {
      await this.checkAndStopExpiredTimers(userId, task.workspaceId);
    }

    // Find running timer for this user
    const runningTimer = await this.prisma.timeLog.findFirst({
      where: {
        userId,
                taskId,
        isRunning: true,
      },
    });

    if (!runningTimer) {
      throw new NotFoundException('No running timer found for this task');
    }

    // Calculate duration
    const endTime = new Date();
    const durationSeconds = Math.floor((endTime.getTime() - runningTimer.startTime.getTime()) / 1000);

    // Update timer to stop it
    const timeLog = await this.prisma.timeLog.update({
      where: { id: runningTimer.id },
      data: {
        endTime,
        durationSeconds,
        isRunning: false,
        description: stopTimerDto.description || runningTimer.description,
      },
      include: {
        user: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
      },
    });

    // Update task's actualHours (convert seconds to hours)
    const hoursSpent = durationSeconds / 3600;
    await this.prisma.task.update({
      where: { id: taskId },
      data: {
        actualHours: {
          increment: hoursSpent,
        },
      },
    });

    return timeLog;
  }

  async getTaskTimeLogs(taskId: number) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${taskId} not found`);
    }

    return this.prisma.timeLog.findMany({
      where: { 
        taskId, 
                isRunning: false, // Only include completed time logs
        durationSeconds: { not: null }, // Only include logs with duration
      },
      include: {
        user: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
      },
      orderBy: {
        startTime: 'desc',
      },
    });
  }

  private getValidStatusTransitions(currentStatus: string): string[] {
    const transitions: Record<string, string[]> = {
      'Scheduled': ['In Progress', 'Done'],
      'In Progress': ['Scheduled', 'Done'],
      'Done': ['Scheduled', 'In Progress'],
    };

    // KNOWN GAP (matches Server behavior, not a recovery bug): Old failed closed here
    // (blocked all transitions on an unrecognized status); Server fails open (permits
    // any transition). Preserved to match production; flagged for a deliberate
    // review/fix decision later, not silently reverted.
    return transitions[currentStatus] || ['Scheduled', 'In Progress', 'Done'];
  }

  private calculateNextOccurrence(
    recurrenceType: string,
    recurrenceConfig: string | null,
    baseDate?: string | Date
  ): Date {
    const base = baseDate ? new Date(baseDate) : new Date();
    let nextDate = new Date(base);

    switch (recurrenceType) {
      case 'after-completion':
        // Next occurrence will be set when task is completed
        return new Date();
        
      case 'daily':
        nextDate.setDate(nextDate.getDate() + 1);
        break;
        
      case 'workday':
        nextDate.setDate(nextDate.getDate() + 1);
        // Skip weekends
        while (nextDate.getDay() === 0 || nextDate.getDay() === 6) {
          nextDate.setDate(nextDate.getDate() + 1);
        }
        break;
        
      case 'weekly':
        nextDate.setDate(nextDate.getDate() + 7);
        break;
        
      case 'monthly':
        nextDate.setMonth(nextDate.getMonth() + 1);
        break;
        
      case 'yearly':
        nextDate.setFullYear(nextDate.getFullYear() + 1);
        break;
        
      case 'custom':
        if (recurrenceConfig) {
          try {
            const config = JSON.parse(recurrenceConfig);
            nextDate = this.calculateCustomRecurrence(nextDate, config);
          } catch (e) {
            // If parsing fails, default to daily
            nextDate.setDate(nextDate.getDate() + 1);
          }
        }
        break;
        
      default:
        nextDate.setDate(nextDate.getDate() + 1);
    }

    return nextDate;
  }

  private calculateCustomRecurrence(baseDate: Date, config: any): Date {
    const nextDate = new Date(baseDate);
    const { frequency, unit, selectedWeekdays, endType, endDate, occurrences } = config;

    switch (unit) {
      case 'days':
        nextDate.setDate(nextDate.getDate() + (frequency || 1));
        break;
      case 'weeks':
        // If specific weekdays are selected, find the next matching weekday
        if (selectedWeekdays && selectedWeekdays.length > 0) {
          nextDate.setDate(nextDate.getDate() + 1);
          while (!selectedWeekdays.includes(nextDate.getDay())) {
            nextDate.setDate(nextDate.getDate() + 1);
            // Prevent infinite loop
            if (nextDate.getTime() - baseDate.getTime() > 7 * 24 * 60 * 60 * 1000 * (frequency || 1)) {
              break;
            }
          }
        } else {
          nextDate.setDate(nextDate.getDate() + (7 * (frequency || 1)));
        }
        break;
      case 'months':
        nextDate.setMonth(nextDate.getMonth() + (frequency || 1));
        break;
      case 'years':
        nextDate.setFullYear(nextDate.getFullYear() + (frequency || 1));
        break;
    }

    // Check if we've reached the end condition
    if (endType === 'on' && endDate) {
      const endDateTime = new Date(endDate);
      if (nextDate > endDateTime) {
        return null; // No more occurrences
      }
    }

    return nextDate;
  }

  async createRecurringTaskInstance(originalTaskId: number): Promise<any> {
    const originalTask = await this.prisma.task.findFirst({
      where: { id: originalTaskId },
      include: { subtasks: true },
    });

    if (!originalTask || !originalTask.isRecurring) {
      throw new BadRequestException('Original task is not a recurring task');
    }

    // Generate unique task code for the new instance
    const taskCode = await this.generateTaskCode(originalTask.workspaceId);

    // Create new instance
    const newInstance = await this.prisma.task.create({
      data: {
        workspace: {
          connect: { id: originalTask.workspaceId },
        },
        project: {
          connect: { id: originalTask.projectId },
        },
        assignee: {
          connect: { id: originalTask.assignedTo },
        },
        creator: {
          connect: { id: originalTask.assignedBy },
        },
        taskCode,
        taskTitle: originalTask.taskTitle,
        taskDescription: originalTask.taskDescription,
        taskType: originalTask.taskType,
        priority: originalTask.priority,
        status: 'Scheduled',
        dueDate: originalTask.nextOccurrence,
        estimatedHours: originalTask.estimatedHours,
        isRecurring: false, // Instance is not recurring
        parentTaskId: originalTaskId,
        subtasks: originalTask.subtasks && originalTask.subtasks.length > 0 ? {
          create: originalTask.subtasks.map((subtask, index) => ({
            name: subtask.name,
            isCompleted: false,
            displayOrder: index,
          })),
        } : undefined,
      },
    });

    // Update original task's next occurrence
    const nextOccurrence = this.calculateNextOccurrence(
      originalTask.recurrenceType,
      originalTask.recurrenceConfig,
      originalTask.nextOccurrence
    );

    await this.prisma.task.update({
      where: { id: originalTaskId },
      data: { nextOccurrence },
    });

    return newInstance;
  }

  // ============================================
  // FILE ATTACHMENT METHODS
  // ============================================

  async uploadAttachment(
    taskId: number,
    userId: number,
    file: Express.Multer.File,
  ) {
    // Verify task exists and belongs to tenant
    const task = await this.prisma.task.findFirst({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${taskId} not found`);
    }

    // Create attachment record
    const attachment = await this.prisma.taskAttachment.create({
      data: {
        workspaceId: task.workspaceId,
        taskId,
        fileName: file.filename,
        originalName: file.originalname,
        filePath: file.path,
        fileSize: file.size,
        mimeType: file.mimetype,
        uploadedBy: userId,
      },
      include: {
        uploader: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
      },
    });

    return attachment;
  }

  async uploadAttachmentAsAssigned(
    taskId: number,
    userId: number,
    file: Express.Multer.File,
  ) {
    // Verify task exists and belongs to tenant
    const task = await this.prisma.task.findFirst({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${taskId} not found`);
    }

    // Check if user is assigned to the task
    if (task.assignedTo !== userId) {
      throw new ForbiddenException('You can only upload attachments to tasks assigned to you');
    }

    // Create attachment record
    const attachment = await this.prisma.taskAttachment.create({
      data: {
        workspaceId: task.workspaceId,
        taskId,
        fileName: file.filename,
        originalName: file.originalname,
        filePath: file.path,
        fileSize: file.size,
        mimeType: file.mimetype,
        uploadedBy: userId,
      },
      include: {
        uploader: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
      },
    });

    return attachment;
  }

  async getTaskAttachments(taskId: number) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${taskId} not found`);
    }

    return this.prisma.taskAttachment.findMany({
      where: { taskId },
      include: {
        uploader: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
      },
      orderBy: {
        uploadedDate: 'desc',
      },
    });
  }

  async getAttachment(attachmentId: number) {
    const attachment = await this.prisma.taskAttachment.findFirst({
      where: { id: attachmentId },
    });

    if (!attachment) {
      throw new NotFoundException(`Attachment with ID ${attachmentId} not found`);
    }

    return attachment;
  }

  async deleteAttachment(attachmentId: number) {
    const attachment = await this.prisma.taskAttachment.findFirst({
      where: { id: attachmentId },
    });

    if (!attachment) {
      throw new NotFoundException(`Attachment with ID ${attachmentId} not found`);
    }

    // Delete file from filesystem
    try {
      if (fs.existsSync(attachment.filePath)) {
        await unlinkAsync(attachment.filePath);
      }
    } catch (error) {
      console.error('Error deleting file:', error);
      // Continue with database deletion even if file deletion fails
    }

    // Delete from database
    return this.prisma.taskAttachment.delete({
      where: { id: attachmentId },
    });
  }
}
