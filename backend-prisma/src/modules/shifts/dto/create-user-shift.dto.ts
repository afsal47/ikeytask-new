import { IsInt, IsDateString, IsOptional, IsString, Matches } from 'class-validator';

export class CreateUserShiftDto {
  @IsInt()
  workspaceId: number;

  @IsInt()
  userId: number;

  @IsInt()
  shiftTemplateId: number;

  @IsDateString()
  startDate: string; // ISO date string

  @IsOptional()
  @IsDateString()
  endDate?: string; // ISO date string, optional

  @IsOptional()
  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'overrideStartTime must be in HH:mm format',
  })
  overrideStartTime?: string;

  @IsOptional()
  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'overrideEndTime must be in HH:mm format',
  })
  overrideEndTime?: string;
}

