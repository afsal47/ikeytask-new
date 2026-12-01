import { IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdatePreferencesDto {
  @ApiPropertyOptional({ description: 'User timezone', example: 'America/New_York' })
  @IsString()
  @IsOptional()
  timezone?: string; // e.g., "America/New_York", "Asia/Kolkata"

  @ApiPropertyOptional({ description: 'Time format', enum: ['12h', '24h'], example: '12h' })
  @IsString()
  @IsOptional()
  timeFormat?: string; // "12h" or "24h"

  @ApiPropertyOptional({ description: 'Date format', example: 'YYYY-MM-DD' })
  @IsString()
  @IsOptional()
  dateFormat?: string; // "YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY"

  @ApiPropertyOptional({ description: 'Language code', example: 'en' })
  @IsString()
  @IsOptional()
  language?: string; // "en", "es", etc.

  @ApiPropertyOptional({ description: 'Theme', enum: ['light', 'dark', 'auto'], example: 'light' })
  @IsString()
  @IsOptional()
  theme?: string; // "light", "dark", "auto"
}
