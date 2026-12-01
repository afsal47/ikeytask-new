import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { CreateProjectTodoDto } from './dto/create-project-todo.dto';
import { UpdateProjectTodoDto } from './dto/update-project-todo.dto';
import { ConvertTodosDto } from './dto/convert-todos.dto';

@Injectable()
export class TodosService {
  constructor(private prisma: PrismaService) { }

  private async ensureUserHasProjectPermission(userId: number, projectId: number, requiredPermission: string): Promise<void> {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { workspaceId: true },
    });

    if (!project?.workspaceId) {
      throw new ForbiddenException('Project not found');
    }

    const workspace = await this.prisma.workspace.findUnique({
      where: { id: project.workspaceId },
      select: { ownerId: true },
    });

    if (workspace?.ownerId === userId) {
      return;
    }

    const member = await this.prisma.projectMember.findFirst({
      where: {
        userId,
        projectId,
        workspaceId: project.workspaceId,
        status: 'Active',
      },
      include: {
        projectRole: {
          include: {
            projectRolePermissions: {
              include: { permission: { select: { code: true } } },
            },
          },
        },
      },
    });

    if (!member?.projectRole) {
      throw new ForbiddenException('You do not have permission to perform this action in this project.');
    }

    const codes = member.projectRole.projectRolePermissions?.map((p) => p.permission?.code).filter(Boolean) ?? [];
    if (!codes.includes(requiredPermission)) {
      throw new ForbiddenException(`Missing required permissions: ${requiredPermission}`);
    }
  }

  async create(userId: number, workspaceId: number, createTodoDto: CreateProjectTodoDto) {
    await this.ensureUserHasProjectPermission(userId, createTodoDto.projectId, 'todos.create');

    // Verify project exists and belongs to tenant/workspace
    const project = await this.prisma.project.findFirst({
      where: {
        id: createTodoDto.projectId,        workspaceId,
      },
    });

    if (!project) {
      throw new NotFoundException('Project not found or does not belong to your workspace');
    }

    // Get max order for this project
    const maxOrder = await this.prisma.projectTodo.findFirst({
      where: { projectId: createTodoDto.projectId },
      orderBy: { order: 'desc' },
      select: { order: true },
    });

    const todo = await this.prisma.projectTodo.create({
      data: {        workspaceId,
        projectId: createTodoDto.projectId,
        title: createTodoDto.title,
        description: createTodoDto.description,
        priority: createTodoDto.priority,
        assignedTo: createTodoDto.assignedTo,
        order: createTodoDto.order ?? (maxOrder?.order ?? 0) + 1,
        createdBy: userId,
        status: 'Pending',
      },
      include: {
        assignedUser: {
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
      },
    });

    return todo;
  }

  async findAll(projectId: number, userId: number, includeConverted: boolean = false) {
    await this.ensureUserHasProjectPermission(userId, projectId, 'todos.view');

    const where: any = {
      projectId,
          };

    if (!includeConverted) {
      where.status = {
        not: 'Converted',
      };
    }

    const todos = await this.prisma.projectTodo.findMany({
      where,
      include: {
        assignedUser: {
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
        convertedToTask: {
          select: {
            id: true,
            taskCode: true,
            taskTitle: true,
          },
        },
      },
      orderBy: [
        { order: 'asc' },
        { createdDate: 'asc' },
      ],
    });

    return todos;
  }

  async findOne(projectId: number, id: number, userId: number) {
    await this.ensureUserHasProjectPermission(userId, projectId, 'todos.view');

    const todo = await this.prisma.projectTodo.findFirst({
      where: {
        id,
        projectId,
      },
      include: {
        assignedUser: {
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
        convertedToTask: {
          select: {
            id: true,
            taskCode: true,
            taskTitle: true,
          },
        },
      },
    });

    if (!todo) {
      throw new NotFoundException('Todo not found');
    }

    return todo;
  }

  async update(projectId: number, id: number, userId: number, updateTodoDto: UpdateProjectTodoDto) {
    await this.ensureUserHasProjectPermission(userId, projectId, 'todos.edit');

    const todo = await this.prisma.projectTodo.findFirst({
      where: {
        id,
        projectId,
      },
    });

    if (!todo) {
      throw new NotFoundException('Todo not found');
    }

    // Don't allow updating converted todos
    if (todo.status === 'Converted') {
      throw new ForbiddenException('Cannot update a converted todo');
    }

    const updatedTodo = await this.prisma.projectTodo.update({
      where: { id },
      data: updateTodoDto,
      include: {
        assignedUser: {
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
      },
    });

    return updatedTodo;
  }

  async remove(projectId: number, id: number, userId: number) {
    await this.ensureUserHasProjectPermission(userId, projectId, 'todos.delete');

    const todo = await this.prisma.projectTodo.findFirst({
      where: {
        id,
        projectId,
      },
    });

    if (!todo) {
      throw new NotFoundException('Todo not found');
    }

    // Don't allow deleting converted todos
    if (todo.status === 'Converted') {
      throw new ForbiddenException('Cannot delete a converted todo');
    }

    await this.prisma.projectTodo.delete({
      where: { id },
    });

    return { message: 'Todo deleted successfully' };
  }

  async convertToTask(
    workspaceId: number,
    userId: number,
    projectId: number,
    convertTodosDto: ConvertTodosDto,
  ) {
    await this.ensureUserHasProjectPermission(userId, projectId, 'tasks.create');

    // Verify all todos exist, belong to this project, and are pending
    const todos = await this.prisma.projectTodo.findMany({
      where: {
        id: { in: convertTodosDto.todoIds },
        projectId,
        workspaceId,
        status: 'Pending', // Only pending todos can be converted
      },
      include: {
        project: true,
      },
    });

    if (todos.length !== convertTodosDto.todoIds.length) {
      throw new NotFoundException('Some todos not found or not in Pending status');
    }

    // Generate task code
    // Find the last task globally to ensure uniqueness as taskCode is unique across the table
    const lastTask = await this.prisma.task.findFirst({
      orderBy: { id: 'desc' },
      select: { taskCode: true },
    });

    let taskCodeNumber = 1;
    if (lastTask) {
      const match = lastTask.taskCode.match(/T-(\d+)/);
      if (match) {
        taskCodeNumber = parseInt(match[1], 10) + 1;
      }
    }
    const taskCode = `T-${taskCodeNumber.toString().padStart(3, '0')}`;

    // Create task from combined todos
    // KNOWN GAP (matches Server behavior, not a recovery bug): this hardcodes 'New Task',
    // a status value that doesn't exist in the 3-state Task.status model (Scheduled/In
    // Progress/Done) used everywhere else. Bypasses TasksService.create()/sanitizeStatus()
    // entirely — a genuine inconsistency in Server itself, not introduced by this recovery.
    // Flagged for a deliberate fix decision later.
    const task = await this.prisma.task.create({
      data: {        workspaceId,
        projectId,
        taskCode,
        taskTitle: convertTodosDto.taskData.taskTitle,
        taskDescription: convertTodosDto.taskData.taskDescription,
        taskType: convertTodosDto.taskData.taskType || 'Feature',
        priority: convertTodosDto.taskData.priority || 'Medium',
        status: 'New Task',
        assignedTo: convertTodosDto.taskData.assignedTo || todos[0]?.assignedTo || userId,
        assignedBy: userId,
        dueDate: convertTodosDto.taskData.dueDate ? new Date(convertTodosDto.taskData.dueDate) : null,
        startDate: convertTodosDto.taskData.startDate ? new Date(convertTodosDto.taskData.startDate) : null,
      },
    });

    // Mark all todos as converted and link to task
    await this.prisma.projectTodo.updateMany({
      where: {
        id: { in: convertTodosDto.todoIds },
      },
      data: {
        status: 'Converted',
        convertedToTaskId: task.id,
      },
    });

    // Return task with updated todos
    const updatedTodos = await this.prisma.projectTodo.findMany({
      where: {
        id: { in: convertTodosDto.todoIds },
      },
      include: {
        assignedUser: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
      },
    });

    return {
      task,
      convertedTodos: updatedTodos,
    };
  }
}
