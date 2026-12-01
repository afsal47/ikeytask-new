import { IsArray, IsInt, IsString, IsOptional, IsEnum, IsNotEmpty, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class TaskDataDto {
  @IsString()
  @IsNotEmpty()
  taskTitle: string;

  @IsString()
  @IsOptional()
  taskDescription?: string;

  @IsString()
  @IsOptional()
  taskType?: string;

  @IsEnum(['High', 'Medium', 'Low'])
  @IsOptional()
  priority?: 'High' | 'Medium' | 'Low';

  @IsInt()
  @IsOptional()
  assignedTo?: number;

  @IsString()
  @IsOptional()
  dueDate?: string;

  @IsString()
  @IsOptional()
  startDate?: string;
}

export class ConvertTodosDto {
  @IsArray()
  @IsInt({ each: true })
  @IsNotEmpty()
  todoIds: number[];

  @ValidateNested()
  @Type(() => TaskDataDto)
  @IsNotEmpty()
  taskData: TaskDataDto;
}




















