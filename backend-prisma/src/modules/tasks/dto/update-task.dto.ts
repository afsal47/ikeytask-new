import { IsOptional, IsString, IsNumber, IsDateString, IsInt, Min, Max, IsArray, ValidateNested, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

export class SubtaskDto {
  @IsString()
  name: string;

  @IsBoolean()
  isCompleted: boolean;

  @IsInt()
  @IsOptional()
  displayOrder?: number;
}

export class UpdateTaskDto {
  @IsString()
  @IsOptional()
  taskTitle?: string;

  @IsString()
  @IsOptional()
  taskDescription?: string;

  @IsString()
  @IsOptional()
  taskType?: string;

  @IsString()
  @IsOptional()
  priority?: string;

  @IsString()
  @IsOptional()
  status?: string;

  @IsNumber()
  @IsOptional()
  assignedTo?: number;

  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsNumber()
  @IsOptional()
  estimatedHours?: number;

  @IsNumber()
  @IsOptional()
  actualHours?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  @Max(100)
  progressPercent?: number;

  @IsNumber()
  @IsOptional()
  reviewerId?: number;

  @IsString()
  @IsOptional()
  reviewStatus?: string;

  @IsString()
  @IsOptional()
  reviewNotes?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SubtaskDto)
  @IsOptional()
  subtasks?: SubtaskDto[];

  @IsBoolean()
  @IsOptional()
  isRecurring?: boolean;

  @IsString()
  @IsOptional()
  recurrenceType?: string;

  @IsString()
  @IsOptional()
  recurrenceConfig?: string;
}
