# Prisma Studio Database Access Fix

## Issue
Error: "Unable to open the database file" (Error code 14) when opening Prisma Studio on Windows.

## Solution

### Option 1: Run Prisma Studio from Project Root (Recommended)

**On Windows (PowerShell/CMD):**
```bash
cd C:\Users\Cyber\OneDrive\Desktop\Ikey\ikey-task\backend-prisma
npm run prisma:studio
```

**Important:** Make sure you're in the `backend-prisma` directory when running the command.

### Option 2: Use Absolute Path in .env

If the relative path doesn't work, update `.env`:

```env
DATABASE_URL="file:C:/Users/Cyber/OneDrive/Desktop/Ikey/ikey-task/backend-prisma/prisma/dev.db"
```

**Note:** Use forward slashes (`/`) even on Windows for Prisma paths.

### Option 3: Verify Database Location

The database file should be at:
```
backend-prisma/prisma/dev.db
```

Verify it exists:
```bash
dir prisma\dev.db
```

## Database Status

✅ All migrations have been applied successfully
✅ Database is in sync with Prisma schema
✅ Database file exists at: `prisma/dev.db`

## Troubleshooting

1. **Ensure you're in the correct directory:**
   ```bash
   cd backend-prisma
   ```

2. **Check .env file:**
   ```bash
   type .env | findstr DATABASE_URL
   ```
   Should show: `DATABASE_URL="file:./prisma/dev.db"`

3. **Regenerate Prisma Client:**
   ```bash
   npm run prisma:generate
   ```

4. **If still having issues, try absolute path:**
   Update `.env` with:
   ```
   DATABASE_URL="file:C:/Users/Cyber/OneDrive/Desktop/Ikey/ikey-task/backend-prisma/prisma/dev.db"
   ```

## Database Location

- **Path:** `backend-prisma/prisma/dev.db`
- **Full Windows Path:** `C:\Users\Cyber\OneDrive\Desktop\Ikey\ikey-task\backend-prisma\prisma\dev.db`
- **Type:** SQLite
- **Status:** ✅ Migrations applied, ready to use
