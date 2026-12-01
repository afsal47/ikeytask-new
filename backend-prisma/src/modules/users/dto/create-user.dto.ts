import { IsEmail, IsNotEmpty, IsString, MinLength, IsNumber, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({ description: 'Username', example: 'johndoe' })
  @IsString()
  @IsNotEmpty()
  userName: string;

  @ApiProperty({ description: 'User email address', example: 'user@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ description: 'User password (minimum 6 characters)', example: 'password123', minLength: 6 })
  @IsString()
  @MinLength(6)
  password: string;

  /** @deprecated Role model removed — use project roles instead. Field kept for shape compatibility, unused by UsersService.create(). */
  @ApiProperty({ description: 'Role ID (deprecated - use project roles)', required: false })
  @IsNumber()
  @IsOptional()
  roleId?: number;
}
