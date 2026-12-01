import { IsDateString, IsOptional, IsString, Matches, IsInt } from 'class-validator';

export class UpdateUserShiftDto {
  @IsOptional()
  @IsInt()
  shiftTemplateId?: number;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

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

  @IsOptional()
  @IsString()
  status?: string;
}

