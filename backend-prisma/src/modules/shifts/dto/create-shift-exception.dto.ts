import { IsInt, IsDateString, IsOptional, IsString, Matches } from 'class-validator';

export class CreateShiftExceptionDto {
  @IsInt()
  workspaceId: number;

  @IsInt()
  userId: number;

  @IsDateString()
  exceptionDate: string; // ISO date string (date only, time ignored)

  @IsOptional()
  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'startTime must be in HH:mm format',
  })
  startTime?: string; // NULL = closed day

  @IsOptional()
  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'endTime must be in HH:mm format',
  })
  endTime?: string; // NULL = closed day

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

