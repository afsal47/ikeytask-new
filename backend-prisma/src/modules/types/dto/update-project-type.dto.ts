import { IsString, IsBoolean, IsOptional, IsInt } from 'class-validator';

export class UpdateProjectTypeDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  colorCode?: string;

  @IsString()
  @IsOptional()
  icon?: string;

  @IsBoolean()
  @IsOptional()
  isEnabled?: boolean;

  @IsBoolean()
  @IsOptional()
  inheritedFromWorkstation?: boolean;

  @IsInt()
  @IsOptional()
  displayOrder?: number;
}
