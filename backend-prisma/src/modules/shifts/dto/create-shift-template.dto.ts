import { IsString, IsOptional, IsBoolean, IsInt, Matches } from 'class-validator';

export class CreateShiftTemplateDto {
  @IsOptional()
  @IsInt()
  workspaceId?: number;

  @IsString()
  shiftName: string;

  @IsString()
  shiftCode: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'startTime must be in HH:mm format (e.g., 09:00)',
  })
  startTime: string; // HH:mm format

  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'endTime must be in HH:mm format (e.g., 17:00)',
  })
  endTime: string; // HH:mm format

  @IsString()
  workingDays: string; // Comma-separated: "1,2,3,4,5" for Mon-Fri

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'breakStartTime must be in HH:mm format',
  })
  breakStartTime?: string;

  @IsOptional()
  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'breakEndTime must be in HH:mm format',
  })
  breakEndTime?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

