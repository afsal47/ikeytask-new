import { Injectable, BadRequestException } from '@nestjs/common';

@Injectable()
export class WorkspaceInvitationService {
  async createInvitation(
    _workspaceId: number,
    _email: string,
    _roleId: number | null,
    _invitedBy: number,
  ) {
    throw new BadRequestException('Workspace invitations are no longer supported. Use project invitations to add users to projects.');
  }

  async getWorkspaceInvitations(_workspaceId: number, _userId: number) {
    throw new BadRequestException('Workspace invitations are no longer supported. Use project invitations instead.');
  }

  async acceptInvitation(_token: string, _userId: number) {
    throw new BadRequestException('Workspace invitations are no longer supported. Accept project invitations instead.');
  }

  async cancelInvitation(_invitationId: number, _userId: number) {
    throw new BadRequestException('Workspace invitations are no longer supported.');
  }
}
