import { IsString, IsBoolean, IsOptional, IsInt, IsNotEmpty } from 'class-validator';

export class CreateProjectTypeDto {
  @IsInt()
  @IsNotEmpty()
  projectId: number;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  colorCode: string;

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
