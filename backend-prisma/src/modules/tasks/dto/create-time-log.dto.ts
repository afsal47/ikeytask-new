import { IsNumber, IsString, IsOptional, IsDateString, Min } from 'class-validator';

export class CreateTimeLogDto {
  @IsNumber()
  taskId: number;

  @IsNumber()
  @Min(0)
  hoursSpent: number;

  @IsDateString()
  logDate: string;

  @IsString()
  @IsOptional()
  description?: string;
}
