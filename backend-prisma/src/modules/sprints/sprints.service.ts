import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { CreateSprintDto } from './dto/create-sprint.dto';
import { UpdateSprintDto } from './dto/update-sprint.dto';

@Injectable()
export class SprintsService {
  constructor(private prisma: PrismaService) {}

  async create(createSprintDto: CreateSprintDto) {
    // Verify project belongs to tenant
    const project = await this.prisma.project.findFirst({
      where: {
        id: createSprintDto.projectId,
              },
    });

    if (!project) {
      throw new ForbiddenException('Project not found or access denied');
    }

    return this.prisma.sprint.create({
      data: {        workspaceId: project.workspaceId,
        projectId: createSprintDto.projectId,
        sprintName: createSprintDto.sprintName,
        sprintDescription: createSprintDto.sprintDescription,
        startDate: new Date(createSprintDto.startDate),
        endDate: new Date(createSprintDto.endDate),
        status: createSprintDto.status || 'Planning',
      },
      include: {
        project: {
          select: {
            id: true,
            projectName: true,
          },
        },
      },
    });
  }

  async findAll(projectId?: number) {
    const where: any = {};
    
    if (projectId) {
      where.projectId = projectId;
    }

    return this.prisma.sprint.findMany({
      where,
      include: {
        project: {
          select: {
            id: true,
            projectName: true,
          },
        },
        sprintTasks: {
          include: {
            task: {
              select: {
                id: true,
                taskTitle: true,
                status: true,
              },
            },
          },
        },
      },
      orderBy: {
        startDate: 'desc',
      },
    });
  }

  async findOne(id: number) {
    const sprint = await this.prisma.sprint.findFirst({
      where: { id },
      include: {
        project: true,
        sprintTasks: {
          include: {
            task: true,
          },
        },
      },
    });

    if (!sprint) {
      throw new NotFoundException(`Sprint with ID ${id} not found`);
    }

    return sprint;
  }

  async update(id: number, updateSprintDto: UpdateSprintDto) {
    const sprint = await this.prisma.sprint.findFirst({
      where: { id },
    });

    if (!sprint) {
      throw new ForbiddenException('Sprint not found or access denied');
    }

    const updateData: any = {};
    
    if (updateSprintDto.sprintName) updateData.sprintName = updateSprintDto.sprintName;
    if (updateSprintDto.sprintDescription !== undefined) updateData.sprintDescription = updateSprintDto.sprintDescription;
    if (updateSprintDto.startDate) updateData.startDate = new Date(updateSprintDto.startDate);
    if (updateSprintDto.endDate) updateData.endDate = new Date(updateSprintDto.endDate);
    if (updateSprintDto.status) updateData.status = updateSprintDto.status;

    return this.prisma.sprint.update({
      where: { id },
      data: updateData,
      include: {
        project: {
          select: {
            id: true,
            projectName: true,
          },
        },
      },
    });
  }

  async remove(id: number) {
    const sprint = await this.prisma.sprint.findFirst({
      where: { id },
    });

    if (!sprint) {
      throw new ForbiddenException('Sprint not found or access denied');
    }

    return this.prisma.sprint.delete({
      where: { id },
    });
  }

  async addTaskToSprint(sprintId: number, taskId: number, storyPoints?: number) {
    // Verify sprint belongs to tenant
    const sprint = await this.prisma.sprint.findFirst({
      where: { id: sprintId },
    });

    if (!sprint) {
      throw new ForbiddenException('Sprint not found or access denied');
    }

    // Verify task belongs to tenant
    const task = await this.prisma.task.findFirst({
      where: { id: taskId },
    });

    if (!task) {
      throw new ForbiddenException('Task not found or access denied');
    }

    // Get workspaceId from sprint
    const sprintWithWorkspace = await this.prisma.sprint.findUnique({
      where: { id: sprintId },
      select: { workspaceId: true },
    });

    if (!sprintWithWorkspace) {
      throw new NotFoundException('Sprint not found');
    }

    return this.prisma.sprintTask.create({
      data: {        workspaceId: sprintWithWorkspace.workspaceId,
        sprintId,
        taskId,
        storyPoints,
      },
    });
  }

  async removeTaskFromSprint(sprintId: number, taskId: number) {
    const sprintTask = await this.prisma.sprintTask.findFirst({
      where: {
        sprintId,
        taskId,
              },
    });

    if (!sprintTask) {
      throw new NotFoundException('Sprint task not found');
    }

    return this.prisma.sprintTask.delete({
      where: { id: sprintTask.id },
    });
  }
}
