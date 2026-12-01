# Debugging Guide for Prisma Studio Database Access Issue

## Quick Debug Commands

### 1. Test Database Connection
```bash
npm run debug:db
```
This will:
- Check environment variables
- Verify .env file exists and is readable
- Parse and resolve database path
- Test Prisma Client connection
- List all tables in the database

### 2. Debug Prisma Studio Startup
```bash
npm run debug:studio
```
This will:
- Check all prerequisites
- Show environment configuration
- Start Prisma Studio with verbose logging

### 3. Manual Database Test
```bash
node -e "const { PrismaClient } = require('@prisma/client'); const prisma = new PrismaClient(); prisma.\$connect().then(() => console.log('Connected!')).catch(e => console.error('Error:', e.message));"
```

## Step-by-Step Debugging

### Step 1: Verify Database File Exists

**On Windows (PowerShell):**
```powershell
cd C:\Users\Cyber\OneDrive\Desktop\Ikey\ikey-task\backend-prisma
Test-Path prisma\dev.db
Get-Item prisma\dev.db | Select-Object FullName, Length, LastWriteTime
```

**On Windows (CMD):**
```cmd
cd C:\Users\Cyber\OneDrive\Desktop\Ikey\ikey-task\backend-prisma
dir prisma\dev.db
```

**Expected output:** File should exist and show size (~148KB or more)

### Step 2: Check Environment Variables

**On Windows (PowerShell):**
```powershell
Get-Content .env | Select-String DATABASE_URL
```

**On Windows (CMD):**
```cmd
type .env | findstr DATABASE_URL
```

**Expected output:** `DATABASE_URL="file:./prisma/dev.db"` or absolute path

### Step 3: Test Prisma Client Connection

Run the debug script:
```bash
npm run debug:db
```

**Look for:**
- ✓ Connection successful
- ✓ Query successful
- List of tables

**If you see errors:**
- Note the error message and error code
- Check if the database path is correct
- Verify file permissions

### Step 4: Check Current Working Directory

**On Windows (PowerShell):**
```powershell
pwd
```

**On Windows (CMD):**
```cmd
cd
```

**Important:** When running `npm run prisma:studio`, you MUST be in the `backend-prisma` directory.

### Step 5: Run Prisma Studio with Debug Output

```bash
npm run debug:studio
```

This will show:
- Current working directory
- Environment variables
- Database path resolution
- Any startup errors

## Common Issues and Solutions

### Issue 1: "Database does not exist"
**Symptoms:** Error code P1003
**Solution:**
1. Verify file exists: `dir prisma\dev.db`
2. Check .env path: Should be `file:./prisma/dev.db` or absolute path
3. Run migrations: `npm run prisma:migrate`

### Issue 2: "Unable to open database file"
**Symptoms:** Error code 14 (SQLite)
**Solution:**
1. Check file permissions
2. Ensure you're running from project root
3. Try absolute path in .env:
   ```
   DATABASE_URL="file:C:/Users/Cyber/OneDrive/Desktop/Ikey/ikey-task/backend-prisma/prisma/dev.db"
   ```

### Issue 3: Path Resolution Issues
**Symptoms:** Database not found even though file exists
**Solution:**
1. Use absolute path in .env
2. Ensure Prisma Studio runs from project root
3. Check for spaces in path (OneDrive path might cause issues)

### Issue 4: Permission Denied
**Symptoms:** Cannot read/write database
**Solution:**
1. Check file permissions
2. Run terminal as Administrator if needed
3. Check if file is locked by another process

## Advanced Debugging

### Enable Prisma Query Logging

Create a test file `test-connection.js`:
```javascript
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  log: [
    { level: 'query', emit: 'event' },
    { level: 'error', emit: 'stdout' },
    { level: 'warn', emit: 'stdout' },
  ],
});

prisma.$on('query', (e) => {
  console.log('Query: ' + e.query);
  console.log('Params: ' + e.params);
  console.log('Duration: ' + e.duration + 'ms');
});

async function main() {
  try {
    await prisma.$connect();
    console.log('✓ Connected');
    const count = await prisma.tenant.count();
    console.log('Tenants:', count);
  } catch (error) {
    console.error('✗ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
```

Run it:
```bash
node test-connection.js
```

### Check Prisma Client Generation

```bash
npm run prisma:generate
```

Check output for:
- ✓ Generated Prisma Client successfully
- No errors about missing engines
- Correct platform (should match your OS)

### Verify Database Schema

```bash
npx prisma db pull
npx prisma validate
```

## Debugging Checklist

- [ ] Database file exists at `prisma/dev.db`
- [ ] `.env` file exists and contains `DATABASE_URL`
- [ ] Running commands from `backend-prisma` directory
- [ ] Prisma Client generated successfully
- [ ] Migrations applied (`npm run prisma:migrate`)
- [ ] No file permission issues
- [ ] Database not locked by another process
- [ ] Path in .env is correct (relative or absolute)

## Getting Help

If issues persist, collect this information:

1. Output of `npm run debug:db`
2. Output of `npm run debug:studio`
3. Contents of `.env` (hide sensitive data)
4. Operating system and version
5. Node.js version (`node --version`)
6. Prisma version (`npx prisma --version`)
7. Full error message from Prisma Studio

## Quick Fixes

### Fix 1: Regenerate Everything
```bash
npm run prisma:generate
npm run prisma:migrate
npm run debug:db
```

### Fix 2: Use Absolute Path
Update `.env`:
```
DATABASE_URL="file:C:/Users/Cyber/OneDrive/Desktop/Ikey/ikey-task/backend-prisma/prisma/dev.db"
```

### Fix 3: Reset Database (⚠️ Deletes Data)
```bash
npm run db:reset
```
