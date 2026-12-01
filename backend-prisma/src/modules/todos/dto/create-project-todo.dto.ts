import { IsString, IsOptional, IsInt, IsEnum, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProjectTodoDto {
  @ApiProperty({ description: 'Project ID', example: 1, type: Number })
  @IsInt()
  @IsNotEmpty()
  projectId: number;

  @ApiProperty({ description: 'Todo title', example: 'Complete project documentation' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional({ description: 'Todo description', example: 'Write comprehensive documentation for the project' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ 
    description: 'Todo priority', 
    enum: ['High', 'Medium', 'Low'],
    example: 'High'
  })
  @IsEnum(['High', 'Medium', 'Low'])
  @IsOptional()
  priority?: 'High' | 'Medium' | 'Low';

  @ApiPropertyOptional({ description: 'User ID of the assignee', example: 10, type: Number })
  @IsInt()
  @IsOptional()
  assignedTo?: number;

  @ApiPropertyOptional({ description: 'Display order', example: 1, type: Number })
  @IsInt()
  @IsOptional()
  order?: number;
}



















