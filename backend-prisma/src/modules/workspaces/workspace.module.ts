import { Module } from "@nestjs/common";
import { WorkspaceController } from "./workspace.controller";
import { WorkSpaceService } from "./workspace.service";
import { WorkspaceInvitationService } from "./workspace-invitation.service";
import { EmailModule } from "../email/email.module";
import { ProjectsModule } from "../projects/projects.module";

@Module({
    imports: [EmailModule, ProjectsModule],
    controllers : [WorkspaceController],
    providers : [WorkSpaceService, WorkspaceInvitationService],
    exports : [WorkSpaceService, WorkspaceInvitationService]
})
export class WorkspaceModule {}