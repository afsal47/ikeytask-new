# Database Seeding System Documentation

## Overview
A comprehensive, environment-aware database seeding system that ensures consistency across development, testing, and production environments. The system is database-agnostic and will work when migrating from SQLite to PostgreSQL/MySQL.

## File Structure
```
backend-prisma/
├── prisma/
│   ├── seed.ts                    # Main seed orchestrator
│   ├── seed.config.ts             # Environment configuration
│   ├── constants/
│   │   └── shared-constants.ts    # Shared constants for frontend/backend
│   └── seeds/
│       ├── production.seed.ts     # Production-specific seeds
│       └── utils.seed.ts          # Seeding utilities
```

## Key Features

### 1. **Environment-Aware Seeding**
- Development: Full demo data with multiple projects and users
- Production: Minimal essential data only
- Test: Lightweight dataset for testing

### 2. **Shared Constants**
Constants are defined once and used everywhere:
- Task Statuses (New Task, Backlog, To Do, In Progress, etc.)
- Task Types (Feature, Bug, Improvement, Operational, etc.)
- Task Priorities (None, Low, Medium, High, Critical)
- Event Types (Meeting, Online Call, Interview, etc.)
- User Roles (Admin, Manager, Team Lead, Developer, Viewer)

### 3. **Idempotent Operations**
Uses `upsert` operations to ensure:
- Seeds can be run multiple times safely
- No duplicate data creation
- Existing data is updated, not duplicated

### 4. **Database Portability**
- Works with any Prisma-supported database
- No database-specific SQL
- Ready for migration from SQLite to PostgreSQL/MySQL

## Available Commands

### Basic Commands
```bash
# Run seed (uses NODE_ENV)
npm run db:seed

# Development seed with demo data
npm run db:seed:dev

# Production seed (minimal data)
npm run db:seed:prod

# Reset database and seed
npm run db:reset

# Force reset without seed
npm run db:reset:force
```

### Environment Variables
```bash
# Control seeding behavior
NODE_ENV=development        # or production, test
SEED_DEMO_DATA=true         # Force demo data creation
CLEAN_BEFORE_SEED=true      # Clean database before seeding

# Production tenant setup
TENANT_CODE=PROD001
TENANT_NAME="Your Company"
ADMIN_EMAIL=admin@company.com
ADMIN_PASSWORD=SecurePass123!
```

## What Gets Seeded

### Development Environment
- **1 Default Tenant** (DEFAULT)
- **1 Admin User** (admin@example.com / Admin@123)
- **5 Demo Users** (Team Lead, Developers, Manager)
- **3 Demo Projects**
  - E-Commerce Platform
  - Mobile App Development
  - Data Analytics Dashboard
- **10 Demo Tasks per Project**
  - Various types, statuses, and priorities
  - Subtasks for some tasks
  - Comments on in-progress tasks
- **1 Active Sprint** with tasks
- **All Task Types** (11 types)
- **All Event Types** (6 types)

### Production Environment
- **1 Tenant** (from env vars)
- **1 Admin User** (from env vars)
- **Essential Task Types Only**
  - Feature, Bug, Improvement, Operational
- **Essential Event Types Only**
  - Meeting, Online Call

## Unique Features

### 1. **Task Code Generation**
Automatically generates unique task codes (T-001, T-002, etc.) that:
- Are tenant-specific
- Handle concurrent creation
- Never duplicate

### 2. **Progress Tracking**
Built-in progress logger for long operations:
```typescript
const progress = new ProgressLogger(100, 'tasks');
// Shows: tasks: 50/100 (50%)
```

### 3. **Batch Operations**
Error-resilient batch creation:
```typescript
await batchCreate(items, createFn, 'users');
// Continues even if some items fail
```

### 4. **Type Inheritance**
Project types automatically inherit from workstation types with ability to:
- Override colors
- Add custom types
- Maintain inheritance link

## Migration Strategy

When migrating databases (SQLite → PostgreSQL):

### 1. **Export Current Data**
```bash
# Export to JSON (implement custom script)
npm run db:export
```

### 2. **Update Configuration**
```prisma
// schema.prisma
datasource db {
  provider = "postgresql"  // Changed from "sqlite"
  url      = env("DATABASE_URL")
}
```

### 3. **Migrate & Seed New Database**
```bash
# Run migrations
prisma migrate deploy

# Seed with production data
npm run db:seed:prod
```

## Best Practices

### 1. **Always Use Upsert**
```typescript
await prisma.tenant.upsert({
  where: { tenantCode: 'DEFAULT' },
  update: { /* ... */ },
  create: { /* ... */ }
});
```

### 2. **Check Before Creating**
```typescript
const existingCount = await prisma.task.count({ where: { tenantId } });
const taskCode = `T-${(existingCount + 1).toString().padStart(3, '0')}`;
```

### 3. **Environment Checks**
```typescript
if (process.env.NODE_ENV === 'production') {
  // Minimal seeding
} else {
  // Full demo data
}
```

### 4. **Error Handling**
```typescript
try {
  await seedOperation();
} catch (error) {
  console.error('Seed failed:', error);
  // Continue with other seeds or exit gracefully
}
```

## Troubleshooting

### Common Issues

1. **Duplicate Key Errors**
   - Solution: Use upsert instead of create
   - Check for unique constraint violations

2. **Foreign Key Violations**
   - Solution: Seed in correct order (tenant → user → project → task)
   - Ensure parent records exist

3. **Permission Errors**
   - Solution: Check database user permissions
   - Ensure write access to database

4. **Memory Issues (Large Seeds)**
   - Solution: Use batch operations
   - Implement pagination for large datasets

## Extending the System

### Adding New Constants
1. Add to `/prisma/constants/shared-constants.ts`
2. Update seed logic in `/prisma/seed.ts`
3. Sync with frontend constants

### Adding New Seed Data
1. Create new template in appropriate section
2. Follow existing patterns (upsert, error handling)
3. Test in development first

### Custom Environment Seeds
1. Create new seed file in `/prisma/seeds/`
2. Import in main `seed.ts`
3. Add environment check

## Maintenance

### Regular Tasks
- Review and update demo data quarterly
- Verify constants sync with frontend
- Test seeds after schema changes
- Monitor seed performance

### Before Production Deployment
1. Test seed with production configuration
2. Verify admin credentials are secure
3. Confirm minimal data approach
4. Test rollback procedures

## Security Considerations

1. **Never commit production credentials**
   - Use environment variables
   - Use secrets management

2. **Default passwords are for development only**
   - Force password change on first login
   - Use strong passwords in production

3. **Limit production seeds**
   - Only essential data
   - No demo/test data
   - Audit trail for changes

## Conclusion

This seeding system provides:
- ✅ Consistency across environments
- ✅ Database portability
- ✅ Type safety with TypeScript
- ✅ Idempotent operations
- ✅ Environment-aware configuration
- ✅ Easy maintenance and extension
- ✅ Production-ready security

The system is ready for your current SQLite setup and future migration to any other database supported by Prisma.