import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { CreateWorkstationTypeDto } from './dto/create-workstation-type.dto';
import { UpdateWorkstationTypeDto } from './dto/update-workstation-type.dto';
import { CreateProjectTypeDto } from './dto/create-project-type.dto';
import { UpdateProjectTypeDto } from './dto/update-project-type.dto';
import { TASK_TYPE_OPTIONS } from '../../../prisma/constants/shared-constants';

@Injectable()
export class TypesService {
  constructor(private prisma: PrismaService) {}

  // ============================================
  // WORKSTATION TASK TYPES
  // ============================================

  async createWorkstationTaskType(workspaceId: number, dto: CreateWorkstationTypeDto) {
    // Check if type already exists
    const existing = await this.prisma.workstationTaskType.findUnique({
      where: {
        workspaceId_name: { workspaceId, name: dto.name }
      }
    });

    if (existing) {
      throw new ConflictException('Task type with this name already exists');
    }

    return this.prisma.workstationTaskType.create({
      data: {        workspaceId,
        ...dto,
      },
    });
  }

  async getWorkstationTaskTypes(workspaceId: number) {
    return this.prisma.workstationTaskType.findMany({
      where: { workspaceId },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async updateWorkstationTaskType(id: number, dto: UpdateWorkstationTypeDto) {
    const existing = await this.prisma.workstationTaskType.findFirst({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Task type not found');
    }

    return this.prisma.workstationTaskType.update({
      where: { id },
      data: dto,
    });
  }

  async deleteWorkstationTaskType(id: number) {
    const existing = await this.prisma.workstationTaskType.findFirst({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Task type not found');
    }

    return this.prisma.workstationTaskType.delete({
      where: { id },
    });
  }

  // ============================================
  // WORKSTATION EVENT TYPES
  // ============================================

  async createWorkstationEventType(workspaceId: number, dto: CreateWorkstationTypeDto) {
    // Check if type already exists
    const existing = await this.prisma.workstationEventType.findUnique({
      where: {
        workspaceId_name: { workspaceId, name: dto.name }
      }
    });

    if (existing) {
      throw new ConflictException('Event type with this name already exists');
    }

    return this.prisma.workstationEventType.create({
      data: {        workspaceId,
        ...dto,
      },
    });
  }

  async getWorkstationEventTypes(workspaceId: number) {
    return this.prisma.workstationEventType.findMany({
      where: { workspaceId },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async updateWorkstationEventType(id: number, dto: UpdateWorkstationTypeDto) {
    const existing = await this.prisma.workstationEventType.findFirst({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Event type not found');
    }

    return this.prisma.workstationEventType.update({
      where: { id },
      data: dto,
    });
  }

  async deleteWorkstationEventType(id: number) {
    const existing = await this.prisma.workstationEventType.findFirst({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Event type not found');
    }

    return this.prisma.workstationEventType.delete({
      where: { id },
    });
  }

  // ============================================
  // PROJECT TASK TYPES
  // ============================================

  async createProjectTaskType(dto: CreateProjectTypeDto) {
    // Get project to get workspaceId
    const project = await this.prisma.project.findUnique({
      where: { id: dto.projectId },
      select: { workspaceId: true },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // Check if type already exists for this project
    const existing = await this.prisma.projectTaskType.findUnique({
      where: {
        workspaceId_projectId_name: {          workspaceId: project.workspaceId,
          projectId: dto.projectId,
          name: dto.name
        }
      }
    });

    if (existing) {
      throw new ConflictException('Task type with this name already exists for this project');
    }

    return this.prisma.projectTaskType.create({
      data: {        workspaceId: project.workspaceId,
        ...dto,
      },
    });
  }

  async getProjectTaskTypes(projectId: number) {
    return this.prisma.projectTaskType.findMany({
      where: { projectId },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async updateProjectTaskType(id: number, dto: UpdateProjectTypeDto) {
    const existing = await this.prisma.projectTaskType.findFirst({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Project task type not found');
    }

    return this.prisma.projectTaskType.update({
      where: { id },
      data: dto,
    });
  }

  async deleteProjectTaskType(id: number) {
    const existing = await this.prisma.projectTaskType.findFirst({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Project task type not found');
    }

    return this.prisma.projectTaskType.delete({
      where: { id },
    });
  }

  // ============================================
  // PROJECT EVENT TYPES
  // ============================================

  async createProjectEventType(dto: CreateProjectTypeDto) {
    // Get project to get workspaceId
    const project = await this.prisma.project.findUnique({
      where: { id: dto.projectId },
      select: { workspaceId: true },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // Check if type already exists for this project
    const existing = await this.prisma.projectEventType.findUnique({
      where: {
        workspaceId_projectId_name: {          workspaceId: project.workspaceId,
          projectId: dto.projectId,
          name: dto.name
        }
      }
    });

    if (existing) {
      throw new ConflictException('Event type with this name already exists for this project');
    }

    return this.prisma.projectEventType.create({
      data: {        workspaceId: project.workspaceId,
        ...dto,
      },
    });
  }

  async getProjectEventTypes(projectId: number) {
    return this.prisma.projectEventType.findMany({
      where: { projectId },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async updateProjectEventType(id: number, dto: UpdateProjectTypeDto) {
    const existing = await this.prisma.projectEventType.findFirst({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Project event type not found');
    }

    return this.prisma.projectEventType.update({
      where: { id },
      data: dto,
    });
  }

  async deleteProjectEventType(id: number) {
    const existing = await this.prisma.projectEventType.findFirst({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Project event type not found');
    }

    return this.prisma.projectEventType.delete({
      where: { id },
    });
  }

  // ============================================
  // UTILITY METHODS
  // ============================================

  /**
   * Initialize project types when a new project is created.
   * Task types: no longer copied from the workspace's WorkstationTaskType configuration —
   * seeded from a fixed default set instead (see TASK_TYPE_OPTIONS usage below).
   * Event types: still copied from the workspace's WorkstationEventType rows, unchanged.
   */
  async initializeProjectTypesFromWorkstation(projectId: number) {
    // Get project to get workspaceId
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { workspaceId: true },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const existingProjectTaskTypes = await this.prisma.projectTaskType.findMany({
      where: { projectId },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    });

    const existingNames = new Set(existingProjectTaskTypes.map((t) => t.name));

    // NOTE: TASK_TYPE_OPTIONS is NOT dead code — despite being removed from seeding.service,
    // it resurfaced here as the source of truth for a new project's default task types.
    // Do not remove.
    const defaultTaskTypes = TASK_TYPE_OPTIONS.filter((t) => t.value === 'Feature' || t.value === 'Bug');

    const createdTaskTypes = await Promise.all(
      defaultTaskTypes
        .filter((t) => !existingNames.has(t.value))
        .map((t, index) =>
          this.prisma.projectTaskType.create({
            data: {
              workspaceId: project.workspaceId,
              projectId,
              name: t.value,
              colorCode: t.color,
              icon: t.icon,
              isEnabled: true,
              inheritedFromWorkstation: false,
              displayOrder: existingProjectTaskTypes.length + index,
            },
          })
        )
    );

    const projectTaskTypes = [...existingProjectTaskTypes, ...createdTaskTypes].sort(
      (a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name),
    );

    // Create project event types from workstation types
    const workstationEventTypes = await this.getWorkstationEventTypes(project.workspaceId);
    const projectEventTypes = await Promise.all(
      workstationEventTypes.map((type) =>
        this.prisma.projectEventType.create({
          data: {            workspaceId: project.workspaceId,
            projectId,
            name: type.name,
            colorCode: type.colorCode,
            icon: type.icon,
            isEnabled: type.isEnabled,
            inheritedFromWorkstation: true,
            displayOrder: type.displayOrder,
          },
        })
      )
    );

    return {
      taskTypes: projectTaskTypes,
      eventTypes: projectEventTypes,
    };
  }

  /**
   * Batch update types - used for the edit types modal
   */
  async batchUpdateWorkstationTypes(
    workspaceId: number,
    taskTypes: Array<{ id?: number; name: string; colorCode: string; icon?: string; isEnabled: boolean; displayOrder: number }>,
    eventTypes: Array<{ id?: number; name: string; colorCode: string; icon?: string; isEnabled: boolean; displayOrder: number }>
  ) {
    const results = {
      taskTypes: [],
      eventTypes: [],
    };

    // Update or create task types
    for (const type of taskTypes) {
      if (type.id) {
        // Update existing
        const updated = await this.updateWorkstationTaskType(type.id, {
          name: type.name,
          colorCode: type.colorCode,
          icon: type.icon,
          isEnabled: type.isEnabled,
          displayOrder: type.displayOrder,
        });
        results.taskTypes.push(updated);
      } else {
        // Create new
        const created = await this.createWorkstationTaskType(workspaceId, {
          name: type.name,
          colorCode: type.colorCode,
          icon: type.icon,
          isEnabled: type.isEnabled,
          displayOrder: type.displayOrder,
        });
        results.taskTypes.push(created);
      }
    }

    // Update or create event types
    for (const type of eventTypes) {
      if (type.id) {
        // Update existing
        const updated = await this.updateWorkstationEventType(type.id, {
          name: type.name,
          colorCode: type.colorCode,
          icon: type.icon,
          isEnabled: type.isEnabled,
          displayOrder: type.displayOrder,
        });
        results.eventTypes.push(updated);
      } else {
        // Create new
        const created = await this.createWorkstationEventType(workspaceId, {
          name: type.name,
          colorCode: type.colorCode,
          icon: type.icon,
          isEnabled: type.isEnabled,
          displayOrder: type.displayOrder,
        });
        results.eventTypes.push(created);
      }
    }

    return results;
  }
}
