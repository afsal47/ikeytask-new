import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { seedPermissions } from '../../../prisma/seeds/permissions.seed';
import { seedProjectRoles } from '../../../prisma/seeds/project-roles.seed';

@Injectable()
export class SeedingService implements OnModuleInit {
  private readonly logger = new Logger(SeedingService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    // Only auto-seed if enabled via environment variable
    if (process.env.AUTO_SEED_ON_STARTUP === 'true') {
      await this.seedIfNeeded();
    }
  }

  /**
   * Check if database needs seeding
   * Returns true if seeding is needed (database is empty)
   */
  async needsSeeding(): Promise<boolean> {
    try {
      // Check if permissions exist
      const permissionCount = await this.prisma.permission.count();
      if (permissionCount === 0) {
        this.logger.log('Permissions not found - seeding needed');
        return true;
      }

      this.logger.log('Database appears to be seeded - no seeding needed');
      return false;
    } catch (error) {
      this.logger.error('Error checking if seeding is needed', error);
      // If we can't check, assume seeding is needed (safe default)
      return true;
    }
  }

  /**
   * Seed database if needed
   */
  async seedIfNeeded(): Promise<void> {
    try {
      const needsSeed = await this.needsSeeding();

      if (!needsSeed) {
        this.logger.log('✅ Database already seeded - skipping full seed');
        // Always ensure project roles exist for all tenants, even if database is seeded
        // This handles cases where project roles weren't seeded initially or new tenants were created
        await this.ensureProjectRolesForAllTenants();
        return;
      }

      this.logger.log('🌱 Starting automatic database seeding...');
      await this.seed();
      this.logger.log('✅ Automatic seeding completed successfully');
    } catch (error) {
      this.logger.error('❌ Automatic seeding failed', error);
      // Don't throw - allow app to start even if seeding fails
      // Admin can manually seed later
    }
  }

  /**
   * Ensure project roles exist for all workspaces
   * This should always run, even if the database appears seeded
   * because project roles might be missing or new workspaces might have been created
   */
  private async ensureProjectRolesForAllTenants(): Promise<void> {
    try {
      this.logger.log('🔍 Ensuring project roles exist...');

      // Get all active workspaces
      const workspaces = await this.prisma.workspace.findMany({
        where: { status: 'Active' },
      });

      // Seed project roles for each workspace
      for (const workspace of workspaces) {
        await seedProjectRoles(this.prisma as any, workspace.id);
      }

      this.logger.log(`✅ Project roles verified for ${workspaces.length} workspace(s)`);
    } catch (error) {
      this.logger.error('❌ Failed to ensure project roles', error);
      // Don't throw - log error but allow app to continue
    }
  }

  /**
   * Run the seed process
   */
  async seed(): Promise<void> {
    this.logger.log('🌱 Starting database seed...');

    try {
      // 1. Seed permissions (must be done first)
      await seedPermissions(this.prisma as any);
      this.logger.log('✅ Permissions seeded');

      // 2. Ensure project roles exist for all active workspaces
      await this.ensureProjectRolesForAllTenants();

      this.logger.log('🎉 Seed completed successfully!');
    } catch (error) {
      this.logger.error('❌ Seed failed:', error);
      throw error;
    }
  }
}
