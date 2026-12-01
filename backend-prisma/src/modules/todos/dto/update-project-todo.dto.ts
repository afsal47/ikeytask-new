import { IsString, IsOptional, IsInt, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProjectTodoDto {
  @ApiPropertyOptional({ description: 'Todo title', example: 'Complete project documentation' })
  @IsString()
  @IsOptional()
  title?: string;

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

  @ApiPropertyOptional({ 
    description: 'Todo status', 
    enum: ['Pending', 'In Progress', 'Completed', 'Converted'],
    example: 'In Progress'
  })
  @IsEnum(['Pending', 'In Progress', 'Completed', 'Converted'])
  @IsOptional()
  status?: 'Pending' | 'In Progress' | 'Completed' | 'Converted';

  @ApiPropertyOptional({ description: 'User ID of the assignee', example: 10, type: Number })
  @IsInt()
  @IsOptional()
  assignedTo?: number;

  @ApiPropertyOptional({ description: 'Display order', example: 1, type: Number })
  @IsInt()
  @IsOptional()
  order?: number;
}



















