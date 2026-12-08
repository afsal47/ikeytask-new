import { Controller, Post, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { SeedingService } from './seeding.service';
import { Public } from '../../common/decorators/public.decorator';

@Controller('seed')
export class SeedingController {
  constructor(private readonly seedingService: SeedingService) {}

  @Public()
  @Get('check')
  async checkNeedsSeed() {
    const needsSeed = await this.seedingService.needsSeeding();
    return {
      needsSeeding: needsSeed,
      message: needsSeed
        ? 'Database needs seeding'
        : 'Database is already seeded',
    };
  }

  // KNOWN GAP (matches Server behavior, not a recovery bug): POST /api/seed/run is @Public(),
  // so anyone who can reach the API can run the seed without logging in, even on a database
  // that is already seeded, and a failure returns the raw error message. Old has the same
  // endpoint, also public. Preserved to match production; flagged for a deliberate fix
  // decision later.
  @Public()
  @Post('run')
  @HttpCode(HttpStatus.OK)
  async runSeed() {
    try {
      await this.seedingService.seed();
      return {
        success: true,
        message: 'Database seeded successfully',
      };
    } catch (error) {
      return {
        success: false,
        message: 'Seeding failed',
        error: error.message,
      };
    }
  }
}






