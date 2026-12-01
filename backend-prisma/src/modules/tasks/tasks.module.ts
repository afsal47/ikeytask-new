import { Module, forwardRef } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { TasksController } from './tasks.controller';
import { TimerCleanupService } from './timer-cleanup.service';
import { ShiftsModule } from '../shifts/shifts.module';

@Module({
  imports: [forwardRef(() => ShiftsModule)], // Use forwardRef to handle circular dependency
  controllers: [TasksController],
  providers: [TasksService, TimerCleanupService],
  exports: [TasksService],
})
export class TasksModule {}
