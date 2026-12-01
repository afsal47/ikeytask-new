# Automatic Database Seeding on Startup

## Overview

The application now supports automatic database seeding when the server starts. This is perfect for production deployments where you can't manually run seeding commands.

## How It Works

1. **On Server Start**: The `SeedingService` checks if the database needs seeding
2. **Smart Detection**: It checks for:
   - Default tenant existence
   - Admin user existence
   - UserWorkspace entry for admin (required for access)
   - Permissions existence
3. **Auto-Seed**: If any of these are missing, it automatically runs the seed process
4. **Idempotent**: Safe to run multiple times - won't create duplicates

## Configuration

### Enable Auto-Seeding

Add this to your `.env` file:

```env
AUTO_SEED_ON_STARTUP=true
```

### Disable Auto-Seeding (Default)

If `AUTO_SEED_ON_STARTUP` is not set or set to `false`, auto-seeding is disabled.

```env
# Auto-seeding disabled (default)
# AUTO_SEED_ON_STARTUP=false
```

## What Gets Seeded

When auto-seeding runs, it creates:

1. ✅ **Permissions** - All system permissions
2. ✅ **Default Tenant** - Tenant with code "DEFAULT"
3. ✅ **Project Roles** - Default project roles (Team Lead, Developer, etc.)
4. ✅ **Default Workspace** - Workspace "WS-001"
5. ✅ **Admin Role** - Admin role with all permissions
6. ✅ **Admin User** - User with email `admin@example.com`
7. ✅ **UserWorkspace Entry** - Links admin user to workspace (required for access)
8. ✅ **Workstation Types** - Task and event types

## Default Admin Credentials

After auto-seeding, you can login with:

- **Email:** `admin@example.com`
- **Password:** `Admin@123`

⚠️ **IMPORTANT:** Change the password immediately after first login!

## Production Deployment

### Step 1: Add Environment Variable

In your `.env` file on the server:

```env
AUTO_SEED_ON_STARTUP=true
NODE_ENV=production
DATABASE_URL=postgresql://...
JWT_SECRET=...
CORS_ORIGIN=https://yourdomain.com
```

### Step 2: Deploy and Start

When you start the application, it will:
1. Connect to the database
2. Check if seeding is needed
3. Automatically seed if needed
4. Start the server

### Step 3: Verify

Check the logs to see if seeding ran:

```
[SeedingService] 🌱 Starting automatic database seeding...
[SeedingService] ✅ Permissions seeded
[SeedingService] ✅ Default tenant created
[SeedingService] ✅ Project roles seeded
[SeedingService] ✅ Default workspace created
[SeedingService] ✅ Admin role created
[SeedingService] ✅ Admin user created
[SeedingService] ✅ Workstation types seeded
[SeedingService] ✅ Automatic seeding completed successfully
```

Or if already seeded:

```
[SeedingService] ✅ Database already seeded - skipping
```

## Manual Seeding (Alternative)

If you prefer to seed manually, you can:

1. **Disable auto-seeding:**
   ```env
   AUTO_SEED_ON_STARTUP=false
   ```

2. **Run seed manually:**
   ```bash
   NODE_ENV=production npm run db:seed:prod
   ```

## Troubleshooting

### Seeding Runs Every Time

If seeding runs every startup, check:
- Is the admin user being created?
- Is the UserWorkspace entry being created?
- Check database logs for errors

### Seeding Fails Silently

The service logs errors but doesn't crash the app. Check logs:
```bash
pm2 logs ikey-backend
# or
tail -f /path/to/logs
```

### Database Connection Issues

Make sure `DATABASE_URL` is correct and the database is accessible before the app starts.

## API Endpoint (Future)

You can also trigger seeding manually via API (if needed):

```typescript
// In your controller
@Post('admin/seed')
async triggerSeed() {
  await this.seedingService.seedIfNeeded();
  return { message: 'Seeding completed' };
}
```

## Security Notes

1. **Auto-seeding only runs on startup** - Not on every request
2. **Idempotent** - Safe to run multiple times
3. **Checks before seeding** - Won't overwrite existing data unnecessarily
4. **Logs everything** - All seeding actions are logged

## Best Practices

1. **Enable in production** - Set `AUTO_SEED_ON_STARTUP=true` in production
2. **Monitor logs** - Check logs after deployment to verify seeding
3. **Change default password** - Immediately change admin password after first login
4. **Backup before seeding** - If you have existing data, backup first (though it's idempotent)

