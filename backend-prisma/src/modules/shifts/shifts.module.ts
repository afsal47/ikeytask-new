import { Module } from '@nestjs/common';
import { ShiftsService } from './shifts.service';
import { ShiftsController } from './shifts.controller';

@Module({
  controllers: [ShiftsController],
  providers: [ShiftsService],
  exports: [ShiftsService], // Export so TasksService can use it
})
export class ShiftsModule {}

