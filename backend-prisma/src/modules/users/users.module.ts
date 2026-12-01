import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { ShiftsModule } from '../shifts/shifts.module';
import { ProjectsModule } from '../projects/projects.module';

@Module({
  imports: [ShiftsModule, ProjectsModule], // Import ShiftsModule to use ShiftsService, ProjectsModule to use ProjectsService
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
