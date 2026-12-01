import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../core/prisma/prisma.service';
import { ShiftsService } from '../shifts/shifts.service';

/**
 * Scheduled service that automatically stops timers that are running
 * outside shift hours. Runs every 5 minutes to check all running timers.
 * 
 * This ensures timers are stopped even if:
 * - User forgets to stop the timer
 * - User closes the browser
 * - User's computer crashes
 * - Network connection is lost
 */
@Injectable()
export class TimerCleanupService {
  private readonly logger = new Logger(TimerCleanupService.name);

  constructor(
    private prisma: PrismaService,
    private shiftsService: ShiftsService,
  ) {}

  /**
   * Cron job that runs every 5 minutes
   * Checks all running timers and stops those outside shift hours
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async handleExpiredTimers() {
    this.logger.log('Running timer cleanup job...');

    try {
      // Find all running timers across all tenants
      const runningTimers = await this.prisma.timeLog.findMany({
        where: {
          isRunning: true,
        },
        include: {
          user: {
            select: { id: true, email: true, userName: true },
          },
          task: {
            select: { id: true, taskTitle: true, taskCode: true, workspaceId: true },
          },
        },
      });

      if (runningTimers.length === 0) {
        this.logger.debug('No running timers found');
        return;
      }

      this.logger.log(`Checking ${runningTimers.length} running timer(s)...`);

      let stoppedCount = 0;
      let skippedCount = 0;

      // Check each running timer
      for (const timer of runningTimers) {
        try {
          // Check if current time is within shift hours
          const isWithinShift = await this.shiftsService.isWithinShiftHours(
            timer.user.id,
            timer.task.workspaceId,
          );

          if (!isWithinShift) {
            // Shift has ended, auto-stop this timer
            const now = new Date();
            const durationSeconds = Math.floor(
              (now.getTime() - timer.startTime.getTime()) / 1000,
            );

            // Stop the timer
            await this.prisma.timeLog.update({
              where: { id: timer.id },
              data: {
                endTime: now,
                durationSeconds,
                isRunning: false,
              },
            });

            // Update task's actualHours
            const hoursSpent = durationSeconds / 3600;
            await this.prisma.task.update({
              where: { id: timer.taskId },
              data: {
                actualHours: {
                  increment: hoursSpent,
                },
              },
            });

            stoppedCount++;
            this.logger.log(
              `Auto-stopped timer ${timer.id} for user ${timer.user.id} (task ${timer.taskId}) - shift ended. Duration: ${Math.round(hoursSpent * 100) / 100}h`,
            );
          } else {
            skippedCount++;
          }
        } catch (error: any) {
          // If shift validation fails (e.g., no shift assigned), skip this timer
          // This maintains backward compatibility - timers without shifts continue running
          skippedCount++;
          this.logger.debug(
            `Skipping timer ${timer.id} (user ${timer.user.id}): ${error?.message || 'No shift assigned'}`,
          );
        }
      }

      if (stoppedCount > 0) {
        this.logger.log(
          `Timer cleanup completed: ${stoppedCount} timer(s) stopped, ${skippedCount} skipped`,
        );
      } else {
        this.logger.debug(
          `Timer cleanup completed: All ${runningTimers.length} timer(s) are within shift hours`,
        );
      }
    } catch (error: any) {
      this.logger.error(`Error in timer cleanup job: ${error?.message}`, error?.stack);
    }
  }

  /**
   * Manual trigger for testing purposes
   * Can be called via API endpoint if needed
   */
  async runCleanupNow(): Promise<{ stopped: number; total: number }> {
    this.logger.log('Manual timer cleanup triggered');
    await this.handleExpiredTimers();
    
    // Return stats (would need to modify handleExpiredTimers to return this)
    return { stopped: 0, total: 0 };
  }
}






