import { IsString, IsOptional, IsInt, Min, Max, IsEnum } from 'class-validator';

export enum ReviewStatus {
  APPROVED = 'Approved',
  REJECTED = 'Rejected',
  CHANGES_REQUESTED = 'Changes Requested',
}

export class CreateReviewDto {
  @IsEnum(ReviewStatus)
  reviewStatus: ReviewStatus;

  @IsOptional()
  @IsString()
  reviewNotes?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  codeQuality?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  functionality?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  standards?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  documentation?: number;
}