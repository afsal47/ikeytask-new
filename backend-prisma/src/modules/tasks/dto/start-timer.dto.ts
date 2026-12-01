import { IsNumber, IsString, IsOptional } from 'class-validator';

export class StartTimerDto {
  @IsNumber()
  taskId: number;

  @IsString()
  @IsOptional()
  description?: string;
}













