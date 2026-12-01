import { IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CreateWorkspaceDto {
  @ApiPropertyOptional({ description: 'Workspace display name', example: 'My Workspace' })
  @IsString()
  @IsOptional()
  workspaceName?: string;

  @ApiPropertyOptional({ description: 'Workspace description', example: 'Default workspace' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'JSON string for workspace settings (theme, notifications, etc.)' })
  @IsString()
  @IsOptional()
  settings?: string;
}
