# Automatic Seeding Setup - Quick Guide

## ✅ Solution Implemented

Your application now supports **automatic database seeding on server startup**. This means you don't need to manually run seeding commands on your Hostinger VPS!

## 🚀 How to Enable

### Step 1: Add to `.env` File

Add this line to your `.env` file on the server:

```env
AUTO_SEED_ON_STARTUP=true
```

### Step 2: Deploy and Start

That's it! When the server starts, it will:
1. Check if the database needs seeding
2. Automatically seed if needed (creates admin user, permissions, etc.)
3. Start normally

## 📋 What Happens on Startup

The server checks for:
- ✅ Default tenant exists
- ✅ Admin user exists  
- ✅ Admin has UserWorkspace entry (required for access)
- ✅ Permissions exist

If any are missing, it automatically runs the seed process.

## 🔒 Default Admin Credentials

After auto-seeding completes, login with:
- **Email:** `admin@example.com`
- **Password:** `Admin@123`

⚠️ **Change the password immediately after first login!**

## 📝 Complete `.env` Example

```env
# Database Configuration
DATABASE_URL=postgresql://username:password@host:5432/database_name?schema=public&connection_limit=10&pool_timeout=20

# Server Configuration
PORT=3000
NODE_ENV=production

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters-long
JWT_EXPIRES_IN=24h

# CORS Configuration
CORS_ORIGIN=https://yourdomain.com

# Auto-Seeding (Enable this!)
AUTO_SEED_ON_STARTUP=true
```

## 🎯 Benefits

1. **No Manual Commands** - Seeding happens automatically
2. **Smart Detection** - Only seeds if needed
3. **Idempotent** - Safe to run multiple times
4. **Production Ready** - Perfect for VPS deployments
5. **Logs Everything** - Check logs to see what happened

## 📊 Check Logs

After starting the server, check logs to see if seeding ran:

```bash
pm2 logs ikey-backend
```

You should see:
```
[SeedingService] 🌱 Starting automatic database seeding...
[SeedingService] ✅ Permissions seeded
[SeedingService] ✅ Default tenant created
[SeedingService] ✅ Admin user created
[SeedingService] ✅ Automatic seeding completed successfully
```

Or if already seeded:
```
[SeedingService] ✅ Database already seeded - skipping
```

## 🔄 Disable Auto-Seeding

If you want to disable it, either:
- Remove the `AUTO_SEED_ON_STARTUP` line from `.env`
- Set it to `false`: `AUTO_SEED_ON_STARTUP=false`

Then seed manually:
```bash
NODE_ENV=production npm run db:seed:prod
```

## 🐛 Troubleshooting

### Seeding Doesn't Run
- Check `AUTO_SEED_ON_STARTUP=true` is in `.env`
- Check logs for errors
- Verify database connection works

### Seeding Runs Every Time
- Check if admin user is being created
- Check if UserWorkspace entry is being created
- Review logs for specific errors

### App Won't Start
- Check database connection
- Verify all required environment variables are set
- Check logs for specific error messages

## 📚 More Information

See `AUTO_SEEDING.md` for detailed documentation.

