import { IsString, IsBoolean, IsOptional, IsInt, IsNotEmpty } from 'class-validator';

export class CreateWorkstationTypeDto {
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

  @IsInt()
  @IsOptional()
  displayOrder?: number;
}
