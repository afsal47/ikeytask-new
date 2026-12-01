import { IsNotEmpty, IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LoginDto {
  @ApiPropertyOptional({ description: 'Tenant code (optional - for backward compatibility)', example: 'tenant1' })
  @IsString()
  @IsOptional()
  tenantCode?: string; // Optional - for backward compatibility

  @ApiProperty({ description: 'Username or email address', example: 'johndoe or user@example.com' })
  @IsString()
  @IsNotEmpty()
  usernameOrEmail: string;

  @ApiProperty({ description: 'User password', example: 'password123' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
