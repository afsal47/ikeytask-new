import { IsEmail, IsOptional, IsString, MinLength, IsNumber } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateUserDto {
  @ApiPropertyOptional({ description: 'Username', example: 'johndoe' })
  @IsString()
  @IsOptional()
  userName?: string;

  @ApiPropertyOptional({ description: 'User email', example: 'user@example.com' })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ description: 'Password (min 6 characters)', example: 'password123', minLength: 6 })
  @IsString()
  @MinLength(6)
  @IsOptional()
  password?: string;

  @ApiPropertyOptional({ description: 'Role ID', example: 1 })
  @IsNumber()
  @IsOptional()
  roleId?: number;

  @ApiPropertyOptional({ description: 'User status', enum: ['Active', 'Inactive'], example: 'Active' })
  @IsString()
  @IsOptional()
  status?: string;
}
