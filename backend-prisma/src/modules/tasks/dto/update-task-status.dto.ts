import { IsString, IsEnum, IsOptional, IsInt, Min, Max } from 'class-validator';

export enum TaskStatus {
  SCHEDULED = 'Scheduled',
  IN_PROGRESS = 'In Progress',
  DONE = 'Done',
}

export class UpdateTaskStatusDto {
  @IsEnum(TaskStatus)
  status: TaskStatus;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  progressPercent?: number;

  @IsOptional()
  @IsString()
  comment?: string;
}