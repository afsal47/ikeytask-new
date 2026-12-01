import { IsNotEmpty, IsString, IsOptional, IsDateString, IsInt } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProjectDto {
  @ApiProperty({ description: 'Project name', example: 'Website Redesign' })
  @IsString()
  @IsNotEmpty()
  projectName: string;

  @ApiPropertyOptional({ description: 'Project description', example: 'Complete redesign of company website' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Project start date (ISO format)', example: '2024-01-01T00:00:00.000Z' })
  @IsDateString()
  @IsNotEmpty()
  startDate: string;

  @ApiPropertyOptional({ description: 'Project end date (ISO format)', example: '2024-12-31T00:00:00.000Z' })
  @IsDateString()
  @IsOptional()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Project status', example: 'Active' })
  @IsString()
  @IsOptional()
  status?: string;

  @ApiPropertyOptional({ description: 'Workspace ID', example: 1 })
  @IsInt()
  @IsOptional()
  workspaceId?: number;
}
