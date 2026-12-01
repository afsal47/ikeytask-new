import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { CreateShiftTemplateDto } from './dto/create-shift-template.dto';
import { UpdateShiftTemplateDto } from './dto/update-shift-template.dto';
import { CreateUserShiftDto } from './dto/create-user-shift.dto';
import { UpdateUserShiftDto } from './dto/update-user-shift.dto';
import { CreateShiftExceptionDto } from './dto/create-shift-exception.dto';
import { UpdateShiftExceptionDto } from './dto/update-shift-exception.dto';

export interface EffectiveShiftTimes {
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  workingDays: number[]; // Array of day numbers (0-6)
  timezone: string;
  breakStartTime?: string;
  breakEndTime?: string;
  isClosed: boolean; // true if day is closed (no timer allowed)
}

export interface TimerValidationResult {
  valid: boolean;
  reason?: string;
  nextAvailableTime?: Date;
  shiftInfo?: EffectiveShiftTimes;
}

@Injectable()
export class ShiftsService {
  constructor(private prisma: PrismaService) {}

  // ============================================
  // SHIFT TEMPLATE METHODS
  // ============================================

  // Behavior change from Old: workspaceId is now a required injected param (from the controller's new guard), not optional via createDto.workspaceId — global (workspaceId: null) templates can no longer be created through this endpoint.
  async createShiftTemplate(userId: number, workspaceId: number, createDto: CreateShiftTemplateDto) {
    // Validate working days format
    this.validateWorkingDays(createDto.workingDays);

    return this.prisma.shiftTemplate.create({
      data: {        workspaceId,
        shiftName: createDto.shiftName,
        shiftCode: createDto.shiftCode,
        description: createDto.description,
        startTime: createDto.startTime,
        endTime: createDto.endTime,
        workingDays: createDto.workingDays,
        timezone: createDto.timezone || 'UTC',
        breakStartTime: createDto.breakStartTime,
        breakEndTime: createDto.breakEndTime,
        isDefault: createDto.isDefault || false,
        createdBy: userId,
      },
    });
  }

  // Behavior change from Old: scoping tightened, not loosened (unlike most other modules in this recovery) — global/shared templates are no longer returned by this call under any workspaceId value, and only Active templates show. Old intentionally returned all statuses and included global templates; this is a narrower result set.
  async getShiftTemplates(workspaceId?: number) {
    if (workspaceId === undefined || workspaceId === null) {
      return [];
    }

    return this.prisma.shiftTemplate.findMany({
      where: {
        workspaceId,
        status: 'Active',
      },
      orderBy: { createdDate: 'desc' },
    });
  }

  async getShiftTemplateById(id: number) {
    const template = await this.prisma.shiftTemplate.findFirst({
      where: { id },
    });

    if (!template) {
      throw new NotFoundException(`Shift template with ID ${id} not found`);
    }

    return template;
  }

  async updateShiftTemplate(id: number, updateDto: UpdateShiftTemplateDto) {
    const template = await this.getShiftTemplateById(id);

    if (updateDto.workingDays) {
      this.validateWorkingDays(updateDto.workingDays);
    }

    return this.prisma.shiftTemplate.update({
      where: { id },
      data: updateDto,
    });
  }

  async deleteShiftTemplate(id: number) {
    await this.getShiftTemplateById(id);

    // Soft delete by setting status to Inactive
    return this.prisma.shiftTemplate.update({
      where: { id },
      data: { status: 'Inactive' },
    });
  }

  // ============================================
  // USER SHIFT ASSIGNMENT METHODS
  // ============================================

  /**
   * Auto-assign default shift to a user in a workspace
   * This is called automatically when:
   * 1. User is created (for default workspace)
   * 2. User is added to a new workspace
   * 
   * @param userId - User ID (the user being assigned)
   * @param workspaceId - Workspace ID
   * @param assignedBy - User ID who is performing the assignment (usually admin)
   * @returns The created UserShift or null if no default shift exists
   */
  async autoAssignDefaultShift(userId: number, workspaceId: number, assignedBy: number): Promise<any | null> {
    // Find default shift template for this workspace (workspace-specific or global)
    const defaultShift = await this.prisma.shiftTemplate.findFirst({
      where: {
        isDefault: true,
        status: 'Active',
        OR: [
          { workspaceId: workspaceId }, // Workspace-specific default
          { workspaceId: null }, // Global default
        ],
      },
      orderBy: [
        { workspaceId: 'asc' }, // Prefer workspace-specific over global
      ],
    });

    // If no default shift exists, return null (silent - not an error)
    if (!defaultShift) {
      return null;
    }

    // Check if user already has an active shift in this workspace
    const existingShift = await this.prisma.userShift.findFirst({
      where: {        workspaceId,
        userId,
        status: 'Active',
      },
    });

    // If user already has a shift, don't override it
    if (existingShift) {
      return null;
    }

    // Create the shift assignment starting from today
    try {
      return await this.prisma.userShift.create({
        data: {          workspaceId,
          userId,
          shiftTemplateId: defaultShift.id,
          startDate: new Date(), // Start from today
          endDate: null, // Ongoing
          assignedBy,
        },
        include: {
          shiftTemplate: true,
          user: {
            select: {
              id: true,
              userName: true,
              email: true,
            },
          },
        },
      });
    } catch (error) {
      // If there's an overlap or other error, silently fail (don't break user creation)
      // This can happen if there's a race condition or edge case
      console.warn(`Failed to auto-assign default shift for user ${userId} in workspace ${workspaceId}:`, error);
      return null;
    }
  }

  async createUserShift(userId: number, createDto: CreateUserShiftDto) {
    // Verify shift template exists
    const template = await this.prisma.shiftTemplate.findFirst({
      where: {
        id: createDto.shiftTemplateId,
      },
    });

    if (!template) {
      throw new NotFoundException('Shift template not found');
    }

    // Verify user exists and belongs to tenant
    const user = await this.prisma.user.findFirst({
      where: { id: createDto.userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const startDate = new Date(createDto.startDate);
    const endDate = createDto.endDate ? new Date(createDto.endDate) : null;

    // Validate date range
    if (endDate && endDate < startDate) {
      throw new BadRequestException('End date must be after start date');
    }

    // Check for overlapping shift assignments for the same user in the same workspace
    const existingShifts = await this.prisma.userShift.findMany({
      where: {        workspaceId: createDto.workspaceId,
        userId: createDto.userId,
        status: 'Active', // Only check active shifts
      },
    });

    // Check if the new shift overlaps with any existing shift
    for (const existingShift of existingShifts) {
      const existingStart = new Date(existingShift.startDate);
      const existingEnd = existingShift.endDate ? new Date(existingShift.endDate) : null;

      // Two date ranges overlap if:
      // newStart <= existingEnd (or infinity if null) AND newEnd (or infinity if null) >= existingStart
      const newStartBeforeExistingEnd = existingEnd ? startDate <= existingEnd : true; // null end = ongoing (infinity)
      const newEndAfterExistingStart = endDate ? endDate >= existingStart : true; // null end = ongoing (infinity)

      if (newStartBeforeExistingEnd && newEndAfterExistingStart) {
        const existingEndStr = existingEnd ? existingEnd.toISOString().split('T')[0] : 'ongoing';
        throw new BadRequestException(
          `User already has an active shift assignment in this workspace from ${existingStart.toISOString().split('T')[0]} to ${existingEndStr}. ` +
          `Please end the existing shift or update it instead of creating a new one.`
        );
      }
    }

    return this.prisma.userShift.create({
      data: {        workspaceId: createDto.workspaceId,
        userId: createDto.userId,
        shiftTemplateId: createDto.shiftTemplateId,
        startDate,
        endDate,
        overrideStartTime: createDto.overrideStartTime,
        overrideEndTime: createDto.overrideEndTime,
        assignedBy: userId,
      },
      include: {
        shiftTemplate: true,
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

  async getUserShifts(workspaceId?: number, userId?: number) {
    return this.prisma.userShift.findMany({
      where: {
        ...(workspaceId !== undefined ? { workspaceId } : {}),
        ...(userId !== undefined ? { userId } : {}),
        status: 'Active',
      },
      include: {
        shiftTemplate: true,
        user: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
      },
      orderBy: { startDate: 'desc' },
    });
  }

  async getUserShiftById(id: number) {
    const userShift = await this.prisma.userShift.findFirst({
      where: { id },
      include: {
        shiftTemplate: true,
        user: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
      },
    });

    if (!userShift) {
      throw new NotFoundException(`User shift with ID ${id} not found`);
    }

    return userShift;
  }

  async updateUserShift(id: number, updateDto: UpdateUserShiftDto) {
    const currentShift = await this.getUserShiftById(id);

    const updateData: any = { ...updateDto };
    let newStartDate = currentShift.startDate;
    let newEndDate = currentShift.endDate;

    if (updateDto.startDate) {
      newStartDate = new Date(updateDto.startDate);
      updateData.startDate = newStartDate;
    }
    if (updateDto.endDate !== undefined) {
      newEndDate = updateDto.endDate ? new Date(updateDto.endDate) : null;
      updateData.endDate = newEndDate;
    }

    // Validate date range
    if (newEndDate && newEndDate < newStartDate) {
      throw new BadRequestException('End date must be after start date');
    }

    // Check for overlapping shift assignments (excluding the current shift being updated)
    const existingShifts = await this.prisma.userShift.findMany({
      where: {        workspaceId: currentShift.workspaceId,
        userId: currentShift.userId,
        status: 'Active',
        id: { not: id }, // Exclude the current shift being updated
      },
    });

    // Check if the updated shift overlaps with any other existing shift
    for (const existingShift of existingShifts) {
      const existingStart = new Date(existingShift.startDate);
      const existingEnd = existingShift.endDate ? new Date(existingShift.endDate) : null;

      // Two date ranges overlap if:
      // newStart <= existingEnd (or infinity if null) AND newEnd (or infinity if null) >= existingStart
      const newStartBeforeExistingEnd = existingEnd ? newStartDate <= existingEnd : true; // null end = ongoing (infinity)
      const newEndAfterExistingStart = newEndDate ? newEndDate >= existingStart : true; // null end = ongoing (infinity)

      if (newStartBeforeExistingEnd && newEndAfterExistingStart) {
        const existingEndStr = existingEnd ? existingEnd.toISOString().split('T')[0] : 'ongoing';
        throw new BadRequestException(
          `User already has an active shift assignment in this workspace from ${existingStart.toISOString().split('T')[0]} to ${existingEndStr}. ` +
          `Please end the existing shift before updating this one.`
        );
      }
    }

    return this.prisma.userShift.update({
      where: { id },
      data: updateData,
      include: {
        shiftTemplate: true,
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

  async deleteUserShift(id: number) {
    await this.getUserShiftById(id);

    // Soft delete by setting status to Inactive
    return this.prisma.userShift.update({
      where: { id },
      data: { status: 'Inactive' },
    });
  }

  // ============================================
  // SHIFT EXCEPTION METHODS
  // ============================================

  async createShiftException(userId: number, createDto: CreateShiftExceptionDto) {
    // Verify user exists
    const user = await this.prisma.user.findFirst({
      where: { id: createDto.userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const exceptionDate = new Date(createDto.exceptionDate);
    exceptionDate.setHours(0, 0, 0, 0); // Set to start of day

    // Check if exception already exists for this user and date
    const existing = await this.prisma.shiftException.findFirst({
      where: {
        userId: createDto.userId,
        exceptionDate: exceptionDate,
        status: 'Active',
      },
    });

    if (existing) {
      throw new BadRequestException('Exception already exists for this user and date');
    }

    return this.prisma.shiftException.create({
      data: {        workspaceId: createDto.workspaceId,
        userId: createDto.userId,
        exceptionDate: exceptionDate,
        startTime: createDto.startTime || null,
        endTime: createDto.endTime || null,
        reason: createDto.reason,
        notes: createDto.notes,
        createdBy: userId,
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

  async getShiftExceptions(workspaceId?: number, userId?: number, date?: string) {
    const where: any = {
      ...(workspaceId !== undefined ? { workspaceId } : {}),
      ...(userId !== undefined ? { userId } : {}),
      status: 'Active',
    };

    if (date) {
      const targetDate = new Date(date);
      targetDate.setHours(0, 0, 0, 0);
      const nextDay = new Date(targetDate);
      nextDay.setDate(nextDay.getDate() + 1);
      where.exceptionDate = {
        gte: targetDate,
        lt: nextDay,
      };
    }

    return this.prisma.shiftException.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            userName: true,
            email: true,
          },
        },
      },
      orderBy: { exceptionDate: 'desc' },
    });
  }

  async getShiftExceptionById(id: number) {
    const exception = await this.prisma.shiftException.findFirst({
      where: { id },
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

    if (!exception) {
      throw new NotFoundException(`Shift exception with ID ${id} not found`);
    }

    return exception;
  }

  async updateShiftException(id: number, updateDto: UpdateShiftExceptionDto) {
    await this.getShiftExceptionById(id);

    const updateData: any = { ...updateDto };
    if (updateDto.exceptionDate) {
      const exceptionDate = new Date(updateDto.exceptionDate);
      exceptionDate.setHours(0, 0, 0, 0);
      updateData.exceptionDate = exceptionDate;
    }

    return this.prisma.shiftException.update({
      where: { id },
      data: updateData,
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

  async deleteShiftException(id: number) {
    await this.getShiftExceptionById(id);

    // Soft delete by setting status to Cancelled
    return this.prisma.shiftException.update({
      where: { id },
      data: { status: 'Cancelled' },
    });
  }

  // ============================================
  // SHIFT VALIDATION METHODS (For Timer)
  // ============================================

  /**
   * Get user's active shift assignment for a specific date
   */
  async getUserShiftForDate(
        userId: number,
    workspaceId: number,
    date: Date,
  ) {
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    return this.prisma.userShift.findFirst({
      where: {        workspaceId,
        userId,
        status: 'Active',
        startDate: { lte: targetDate },
        OR: [
          { endDate: null },
          { endDate: { gte: targetDate } },
        ],
      },
      include: {
        shiftTemplate: true,
      },
      orderBy: { startDate: 'desc' }, // Get most recent assignment
    });
  }

  /**
   * Get effective shift times for a user on a specific date
   * Priority: Exception > Override > Template
   */
  async getEffectiveShiftTimes(
        userId: number,
    workspaceId: number,
    date: Date,
  ): Promise<EffectiveShiftTimes | null> {
    // Check for exception first
    const exception = await this.getShiftExceptionForDate(userId, workspaceId, date);

    if (exception) {
      // If both times are null, day is closed
      if (!exception.startTime || !exception.endTime) {
        // Get user shift to get timezone
        const userShift = await this.getUserShiftForDate(userId, workspaceId, date);
        return {
          startTime: '',
          endTime: '',
          workingDays: [],
          timezone: userShift?.shiftTemplate?.timezone || 'UTC',
          isClosed: true,
        };
      }

      // Get user shift to get timezone and working days
      const userShift = await this.getUserShiftForDate(userId, workspaceId, date);
      return {
        startTime: exception.startTime,
        endTime: exception.endTime,
        workingDays: this.parseWorkingDays(userShift?.shiftTemplate?.workingDays || ''),
        timezone: userShift?.shiftTemplate?.timezone || 'UTC',
        isClosed: false,
      };
    }

    // Get user shift assignment
    const userShift = await this.getUserShiftForDate(userId, workspaceId, date);

    if (!userShift) {
      return null; // No shift assigned
    }

    const template = userShift.shiftTemplate;

    // Use override times if available, otherwise use template times
    const startTime = userShift.overrideStartTime || template.startTime;
    const endTime = userShift.overrideEndTime || template.endTime;

    return {
      startTime,
      endTime,
      workingDays: this.parseWorkingDays(template.workingDays),
      timezone: template.timezone || 'UTC',
      breakStartTime: template.breakStartTime || undefined,
      breakEndTime: template.breakEndTime || undefined,
      isClosed: false,
    };
  }

  /**
   * Check if current time is within shift hours
   */
  async isWithinShiftHours(
        userId: number,
    workspaceId: number,
    currentTime?: Date,
  ): Promise<boolean> {
    const now = currentTime || new Date();
    const effectiveTimes = await this.getEffectiveShiftTimes(userId, workspaceId, now);

    if (!effectiveTimes) {
      return false; // No shift assigned
    }

    if (effectiveTimes.isClosed) {
      return false; // Day is closed
    }

    // Check if today is a working day
    const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    if (!effectiveTimes.workingDays.includes(dayOfWeek)) {
      return false; // Not a working day
    }

    // Parse time strings to compare
    const [startHour, startMin] = effectiveTimes.startTime.split(':').map(Number);
    const [endHour, endMin] = effectiveTimes.endTime.split(':').map(Number);

    const startTime = new Date(now);
    startTime.setHours(startHour, startMin, 0, 0);

    const endTime = new Date(now);
    endTime.setHours(endHour, endMin, 0, 0);

    // Check if current time is within shift hours
    return now >= startTime && now <= endTime;
  }

  /**
   * Validate if timer can start (main validation method)
   */
  async validateTimerStart(
        userId: number,
    workspaceId: number,
    currentTime?: Date,
  ): Promise<TimerValidationResult> {
    const now = currentTime || new Date();
    const effectiveTimes = await this.getEffectiveShiftTimes(userId, workspaceId, now);

    // No shift assigned
    if (!effectiveTimes) {
      return {
        valid: false,
        reason: 'No active shift assigned. Please contact your administrator.',
      };
    }

    // Day is closed
    if (effectiveTimes.isClosed) {
      return {
        valid: false,
        reason: 'Today is a closed day. Timer cannot be started.',
      };
    }

    // Check if today is a working day
    const dayOfWeek = now.getDay();
    if (!effectiveTimes.workingDays.includes(dayOfWeek)) {
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      return {
        valid: false,
        reason: `Today is ${dayNames[dayOfWeek]}, which is not a working day for your shift.`,
      };
    }

    // Parse times
    const [startHour, startMin] = effectiveTimes.startTime.split(':').map(Number);
    const [endHour, endMin] = effectiveTimes.endTime.split(':').map(Number);

    const startTime = new Date(now);
    startTime.setHours(startHour, startMin, 0, 0);

    const endTime = new Date(now);
    endTime.setHours(endHour, endMin, 0, 0);

    // Before shift start
    if (now < startTime) {
      const nextAvailable = new Date(startTime);
      return {
        valid: false,
        reason: `Your shift starts at ${effectiveTimes.startTime}. Timer can only be started during shift hours.`,
        nextAvailableTime: nextAvailable,
        shiftInfo: effectiveTimes,
      };
    }

    // After shift end
    if (now > endTime) {
      // Calculate next shift start (tomorrow)
      const nextShift = new Date(now);
      nextShift.setDate(nextShift.getDate() + 1);
      nextShift.setHours(startHour, startMin, 0, 0);

      return {
        valid: false,
        reason: `Your shift ended at ${effectiveTimes.endTime}. Timer cannot be started outside shift hours.`,
        nextAvailableTime: nextShift,
        shiftInfo: effectiveTimes,
      };
    }

    // Check break time (optional - if break enforcement is enabled)
    if (effectiveTimes.breakStartTime && effectiveTimes.breakEndTime) {
      const [breakStartHour, breakStartMin] = effectiveTimes.breakStartTime.split(':').map(Number);
      const [breakEndHour, breakEndMin] = effectiveTimes.breakEndTime.split(':').map(Number);

      const breakStart = new Date(now);
      breakStart.setHours(breakStartHour, breakStartMin, 0, 0);

      const breakEnd = new Date(now);
      breakEnd.setHours(breakEndHour, breakEndMin, 0, 0);

      if (now >= breakStart && now <= breakEnd) {
        return {
          valid: false,
          reason: `Break time: ${effectiveTimes.breakStartTime} - ${effectiveTimes.breakEndTime}. Timer cannot be started during break.`,
          shiftInfo: effectiveTimes,
        };
      }
    }

    // All validations passed
    return {
      valid: true,
      shiftInfo: effectiveTimes,
    };
  }

  /**
   * Get user's current shift info
   */
  async getCurrentShift(userId: number, workspaceId: number) {
    const now = new Date();
    const userShift = await this.getUserShiftForDate(userId, workspaceId, now);

    if (!userShift) {
      return null;
    }

    const effectiveTimes = await this.getEffectiveShiftTimes(userId, workspaceId, now);
    const validation = await this.validateTimerStart(userId, workspaceId, now);

    return {
      userShift,
      effectiveTimes,
      canStartTimer: validation.valid,
      validationResult: validation,
    };
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  private async getShiftExceptionForDate(
        userId: number,
    workspaceId: number,
    date: Date,
  ) {
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const exception = await this.prisma.shiftException.findFirst({
      where: {        workspaceId,
        userId,
        exceptionDate: {
          gte: targetDate,
          lt: nextDay,
        },
        status: 'Active',
      },
    });

    return exception;
  }

  private parseWorkingDays(workingDaysString: string): number[] {
    if (!workingDaysString) {
      return [];
    }

    // Handle comma-separated string: "1,2,3,4,5"
    return workingDaysString
      .split(',')
      .map((day) => parseInt(day.trim(), 10))
      .filter((day) => !isNaN(day) && day >= 0 && day <= 6);
  }

  private validateWorkingDays(workingDays: string) {
    const days = this.parseWorkingDays(workingDays);
    if (days.length === 0) {
      throw new BadRequestException('At least one working day must be specified');
    }
  }
}

