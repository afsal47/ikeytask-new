// Fields without class-validator/Swagger decorators (tenantId, workspaceId, isOwner, workspaceRole, etc.) could not be verified against Server — carried over from Old as-is, presence/shape unconfirmed.
import { Exclude, Transform } from 'class-transformer';

export class RoleResponseDto {
  id: number;
  name: string;
  description?: string;
  status: string;
}

export class UserResponseDto {
  id: number;
  userName: string;
  email: string;
  status: string;
  
  @Transform(({ value }) => value !== null ? Number(value) : null)
  roleId: number | null;
  
  role?: RoleResponseDto;
  workspaceRole?: RoleResponseDto;
  isOwner?: boolean;
  
  tenantId: number;
  workspaceId: number;
  createdDate: Date;

  @Exclude()
  password: string;

  @Exclude()
  oldRole?: string;
}















