import { IsOptional, IsString, IsDateString } from 'class-validator';

export class UpdateSprintDto {
  @IsString()
  @IsOptional()
  sprintName?: string;

  @IsString()
  @IsOptional()
  sprintDescription?: string;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsString()
  @IsOptional()
  status?: string;
}
