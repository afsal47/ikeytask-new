import { Module } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { ProjectsController } from './projects.controller';
import { ProjectInvitationService } from './project-invitation.service';
import { PrismaModule } from '../../core/prisma/prisma.module';
import { EmailModule } from '../email/email.module';
import { TypesModule } from '../types/types.module';

@Module({
  imports: [PrismaModule, EmailModule, TypesModule],
  controllers: [ProjectsController],
  providers: [ProjectsService, ProjectInvitationService],
  exports: [ProjectsService, ProjectInvitationService],
})
export class ProjectsModule {}
