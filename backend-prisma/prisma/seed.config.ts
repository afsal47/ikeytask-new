/**
 * Seed Configuration
 * Environment-specific configuration for database seeding
 */

export interface SeedConfig {
  environment: 'development' | 'test' | 'production';
  cleanBeforeSeed: boolean;
  seedDemoData: boolean;
  numberOfDemoProjects: number;
  tasksPerProject: number;
  usersPerProject: number;
  verbose: boolean;
}

/**
 * Get seed configuration based on environment
 */
export function getSeedConfig(): SeedConfig {
  const env = process.env.NODE_ENV || 'development';
  
  switch (env) {
    case 'production':
      return {
        environment: 'production',
        cleanBeforeSeed: false,
        seedDemoData: false,
        numberOfDemoProjects: 0,
        tasksPerProject: 0,
        usersPerProject: 0,
        verbose: false,
      };
      
    case 'test':
      return {
        environment: 'test',
        cleanBeforeSeed: true,
        seedDemoData: true,
        numberOfDemoProjects: 1,
        tasksPerProject: 5,
        usersPerProject: 3,
        verbose: false,
      };
      
    case 'development':
    default:
      return {
        environment: 'development',
        cleanBeforeSeed: process.env.CLEAN_BEFORE_SEED === 'true',
        seedDemoData: true,
        numberOfDemoProjects: 3,
        tasksPerProject: 10,
        usersPerProject: 5,
        verbose: true,
      };
  }
}

/**
 * Log configuration for transparency
 */
export function logSeedConfig(config: SeedConfig) {
  console.log('📋 Seed Configuration:');
  console.log(`   Environment: ${config.environment}`);
  console.log(`   Clean before seed: ${config.cleanBeforeSeed}`);
  console.log(`   Seed demo data: ${config.seedDemoData}`);
  
  if (config.seedDemoData) {
    console.log(`   Demo projects: ${config.numberOfDemoProjects}`);
    console.log(`   Tasks per project: ${config.tasksPerProject}`);
    console.log(`   Users per project: ${config.usersPerProject}`);
  }
  
  console.log('');
}