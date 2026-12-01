import { IsNotEmpty, IsString, IsNumber, IsOptional, IsDateString, IsArray, ValidateNested, IsBoolean, IsInt } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SubtaskDto {
  @ApiProperty({ description: 'Subtask name', example: 'Design mockups' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Whether subtask is completed', example: false })
  @IsBoolean()
  isCompleted: boolean;

  @ApiPropertyOptional({ description: 'Display order', example: 1 })
  @IsInt()
  @IsOptional()
  displayOrder?: number;
}

export class CreateTaskDto {
  @ApiProperty({ description: 'Project ID', example: 1 })
  @IsNumber()
  @IsNotEmpty()
  projectId: number;

  @ApiProperty({ description: 'Task title', example: 'Implement user authentication' })
  @IsString()
  @IsNotEmpty()
  taskTitle: string;

  @ApiPropertyOptional({ description: 'Task description', example: 'Add JWT-based authentication system' })
  @IsString()
  @IsOptional()
  taskDescription?: string;

  @ApiProperty({ description: 'Task type', example: 'Feature', enum: ['Feature', 'Bug', 'Improvement', 'Refactor'] })
  @IsString()
  @IsNotEmpty()
  taskType: string; // Feature, Bug, Improvement, Refactor

  @ApiProperty({ description: 'Task priority', example: 'High', enum: ['High', 'Medium', 'Low'] })
  @IsString()
  @IsNotEmpty()
  priority: string; // High, Medium, Low

  @ApiPropertyOptional({ description: 'Task status', example: 'Scheduled', enum: ['Scheduled', 'In Progress', 'Done'] })
  @IsString()
  @IsOptional()
  status?: string; // Scheduled, In Progress, Done

  @ApiProperty({ description: 'User ID of assignee', example: 1 })
  @IsNumber()
  @IsNotEmpty()
  assignedTo: number;

  @ApiPropertyOptional({ description: 'Task due date (ISO format)', example: '2024-12-31T00:00:00.000Z' })
  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @ApiPropertyOptional({ description: 'Task start date (ISO format)', example: '2024-01-01T00:00:00.000Z' })
  @IsDateString()
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Estimated hours', example: 8 })
  @IsNumber()
  @IsOptional()
  estimatedHours?: number;

  @ApiPropertyOptional({ description: 'List of subtasks', type: [SubtaskDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SubtaskDto)
  @IsOptional()
  subtasks?: SubtaskDto[];

  @ApiPropertyOptional({ description: 'Whether task is recurring', example: false })
  @IsBoolean()
  @IsOptional()
  isRecurring?: boolean;

  @ApiPropertyOptional({ description: 'Recurrence type', example: 'daily' })
  @IsString()
  @IsOptional()
  recurrenceType?: string;

  @ApiPropertyOptional({ description: 'Recurrence configuration (JSON string)', example: '{"interval": 1}' })
  @IsString()
  @IsOptional()
  recurrenceConfig?: string;
}
