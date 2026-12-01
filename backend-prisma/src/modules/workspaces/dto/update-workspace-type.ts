import { IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateWorkspaceDto {
  @ApiPropertyOptional({ description: 'Workspace code (unique)', example: 'WS-001' })
  @IsString()
  @IsOptional()
  workspaceCode?: string;

  @ApiPropertyOptional({ description: 'Workspace display name', example: 'My Workspace' })
  @IsString()
  @IsOptional()
  workspaceName?: string;

  @ApiPropertyOptional({ description: 'Workspace description', example: 'Updated description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'Workspace status', enum: ['Active', 'Inactive', 'Suspended'], example: 'Active' })
  @IsString()
  @IsOptional()
  status?: string;

  @ApiPropertyOptional({ description: 'JSON string for workspace settings' })
  @IsString()
  @IsOptional()
  settings?: string;
}
