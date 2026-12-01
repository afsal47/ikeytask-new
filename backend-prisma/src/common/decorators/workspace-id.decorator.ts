import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const WorkspaceId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): number | null => { // type inferred from usage + schema
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;

    // Try multiple sources for workspaceId
    // 1. From query string
    if (request.query?.workspaceId) {
      const workspaceId = parseInt(request.query.workspaceId, 10);
      if (!isNaN(workspaceId)) {
        return workspaceId;
      }
    }

    // 2. From request body
    if (request.body?.workspaceId) {
      const workspaceId = parseInt(request.body.workspaceId, 10);
      if (!isNaN(workspaceId)) {
        return workspaceId;
      }
    }

    // 3. From route params
    if (request.params?.workspaceId) {
      const workspaceId = parseInt(request.params.workspaceId, 10);
      if (!isNaN(workspaceId)) {
        return workspaceId;
      }
    }

    if (!user) {
      return null;
    }

    // 4. Direct workspaceId from user object (set by JWT strategy)
    if (user.workspaceId) {
      return user.workspaceId;
    }

    return null;
  },
);
