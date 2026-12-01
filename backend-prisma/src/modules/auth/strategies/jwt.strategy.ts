import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../core/prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    const jwtSecret = configService.get<string>('JWT_SECRET');
    if (!jwtSecret) {
      throw new Error('JWT_SECRET environment variable is required');
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: jwtSecret,
    });
  }

  async validate(payload: any) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        ownedWorkspaces: { select: { id: true } },
        projectMembers: {
          where: { status: 'Active' },
          include: {
            project: { select: { workspaceId: true } },
            projectRole: {
              include: {
                projectRolePermissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user || user.status !== 'Active') {
      throw new UnauthorizedException();
    }

    // Resolve target workspace: honor payload.workspaceId only if the user actually
    // owns it or has an active project membership in it; otherwise fall back to the
    // first owned workspace, then the first project-membership workspace.
    const workspaceId = payload.workspaceId;
    const ownedIds: number[] = user.ownedWorkspaces?.map((w) => w.id) || []; // type inferred from usage + schema
    const projectWorkspaceIds: number[] = [...new Set(user.projectMembers?.map((pm) => pm.project.workspaceId) || [])]; // type inferred from usage + schema
    const targetWorkspaceId: number | null = workspaceId && (ownedIds.includes(workspaceId) || projectWorkspaceIds.includes(workspaceId)) // type inferred from usage + schema
      ? workspaceId
      : ownedIds[0] || projectWorkspaceIds[0];

    const isOwner: boolean = !!targetWorkspaceId && ownedIds.includes(targetWorkspaceId); // type inferred from usage + schema

    let roleName = 'No Role';
    let roleId: number | null = null; // type inferred from usage + schema
    let permissions: string[] = [];

    if (isOwner) {
      // Workspace owner: implicit "Owner" role with every known permission code
      roleName = 'Owner';
      const allPerms = await this.prisma.permission.findMany({ select: { code: true } });
      permissions = allPerms.map((p) => p.code);
    } else if (targetWorkspaceId) {
      const pm = user.projectMembers?.find((m) => m.project.workspaceId === targetWorkspaceId);
      if (pm?.projectRole) {
        roleName = pm.projectRole.name;
        roleId = pm.projectRole.id;
        permissions = pm.projectRole.projectRolePermissions?.map((prp) => prp.permission.code) || [];
      }
    }

    return {
      id: user.id,
      email: user.email,
      workspaceId: targetWorkspaceId || user.workspaceId || workspaceId,
      roleId,
      role: roleName,
      roleDetails: roleName !== 'No Role' ? { id: roleId || 0, name: roleName, permissions } : null,
      userName: user.userName,
      userWorkspaces: [], // NOTE: always empty — UserWorkspace model removed, claim kept for shape compatibility only
    };
  }
}
