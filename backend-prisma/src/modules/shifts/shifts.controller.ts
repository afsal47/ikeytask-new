import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  BadRequestException,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ShiftsService } from './shifts.service';
import { CreateShiftTemplateDto } from './dto/create-shift-template.dto';
import { UpdateShiftTemplateDto } from './dto/update-shift-template.dto';
import { CreateUserShiftDto } from './dto/create-user-shift.dto';
import { UpdateUserShiftDto } from './dto/update-user-shift.dto';
import { CreateShiftExceptionDto } from './dto/create-shift-exception.dto';
import { UpdateShiftExceptionDto } from './dto/update-shift-exception.dto';

@Controller('shifts')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ShiftsController {
  constructor(private shiftsService: ShiftsService) {}

  // ============================================
  // SHIFT TEMPLATE ENDPOINTS
  // ============================================

  @Get('templates')
  @RequirePermissions('time.view')
  async getShiftTemplates(
    @WorkspaceId() workspaceId: number,
  ) {
    const wsId = workspaceId ? parseInt(workspaceId.toString()) : undefined;
    if (!wsId) {
      throw new BadRequestException('Workspace ID is required');
    }
    return this.shiftsService.getShiftTemplates(wsId);
  }

  @Post('templates')
  @RequirePermissions('time.manage')
  async createShiftTemplate(
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body() createDto: CreateShiftTemplateDto,
  ) {
    const wsId = workspaceId ? parseInt(workspaceId.toString()) : undefined;
    if (!wsId) {
      throw new BadRequestException('Workspace ID is required');
    }
    return this.shiftsService.createShiftTemplate(user.id, wsId, createDto);
  }

  @Get('templates/:id')
  async getShiftTemplateById(
    @WorkspaceId() workspaceId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.shiftsService.getShiftTemplateById(id);
  }

  @Put('templates/:id')
  async updateShiftTemplate(
    @WorkspaceId() workspaceId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateShiftTemplateDto,
  ) {
    return this.shiftsService.updateShiftTemplate(id, updateDto);
  }

  @Delete('templates/:id')
  async deleteShiftTemplate(
    @WorkspaceId() workspaceId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.shiftsService.deleteShiftTemplate(id);
  }

  // ============================================
  // USER SHIFT ASSIGNMENT ENDPOINTS
  // ============================================

  @Get('user-shifts')
  async getUserShifts(
    @WorkspaceId() workspaceId: number,
    @Query('userId') userId?: number,
  ) {
    return this.shiftsService.getUserShifts(      workspaceId ? parseInt(workspaceId.toString()) : undefined,
      userId ? parseInt(userId.toString()) : undefined,
    );
  }

  @Post('user-shifts')
  async createUserShift(
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body() createDto: CreateUserShiftDto,
  ) {
    return this.shiftsService.createUserShift(user.id, createDto);
  }

  @Get('user-shifts/:id')
  async getUserShiftById(
    @WorkspaceId() workspaceId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.shiftsService.getUserShiftById(id);
  }

  @Put('user-shifts/:id')
  async updateUserShift(
    @WorkspaceId() workspaceId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateUserShiftDto,
  ) {
    return this.shiftsService.updateUserShift(id, updateDto);
  }

  @Delete('user-shifts/:id')
  async deleteUserShift(
    @WorkspaceId() workspaceId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.shiftsService.deleteUserShift(id);
  }

  @Get('users/:userId/current')
  async getCurrentShift(
    @WorkspaceId() workspaceId: number,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.shiftsService.getCurrentShift(userId, workspaceId);
  }

  // ============================================
  // SHIFT EXCEPTION ENDPOINTS
  // ============================================

  @Get('exceptions')
  async getShiftExceptions(
    @WorkspaceId() workspaceId: number,
    @Query('userId') userId?: number,
    @Query('date') date?: string,
  ) {
    return this.shiftsService.getShiftExceptions(      workspaceId ? parseInt(workspaceId.toString()) : undefined,
      userId ? parseInt(userId.toString()) : undefined,
      date,
    );
  }

  @Post('exceptions')
  async createShiftException(
    @WorkspaceId() workspaceId: number,
    @CurrentUser() user: any,
    @Body() createDto: CreateShiftExceptionDto,
  ) {
    return this.shiftsService.createShiftException(user.id, createDto);
  }

  @Get('exceptions/:id')
  async getShiftExceptionById(
    @WorkspaceId() workspaceId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.shiftsService.getShiftExceptionById(id);
  }

  @Put('exceptions/:id')
  async updateShiftException(
    @WorkspaceId() workspaceId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateShiftExceptionDto,
  ) {
    return this.shiftsService.updateShiftException(id, updateDto);
  }

  @Delete('exceptions/:id')
  async deleteShiftException(
    @WorkspaceId() workspaceId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.shiftsService.deleteShiftException(id);
  }
}

