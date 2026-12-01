# Complete Backend Debugging Guide

This guide covers all methods to debug your NestJS backend application.

## Table of Contents
1. [VS Code Debugging](#vs-code-debugging)
2. [Command Line Debugging](#command-line-debugging)
3. [Logging and Console Debugging](#logging-and-console-debugging)
4. [Database Debugging](#database-debugging)
5. [API Testing](#api-testing)
6. [Common Issues](#common-issues)

---

## VS Code Debugging

### Method 1: Launch Debugger (Recommended for First Time)

This method starts the server and attaches the debugger automatically.

1. **Open VS Code** in the `backend-prisma` directory
2. **Set breakpoints** in your code (click left of line numbers)
3. **Press `F5`** or go to Run and Debug panel (Ctrl+Shift+D)
4. **Select "Debug NestJS (Launch)"** from the dropdown
5. **Press `F5`** to start debugging

The server will start in debug mode and you can set breakpoints in any TypeScript file.

**Example:** Set a breakpoint in `src/modules/users/users.service.ts` at line 119, then make an API request.

### Method 2: Attach to Running Server

This method attaches to a server that's already running in debug mode.

1. **Start the server in debug mode** from terminal:
   ```bash
   npm run start:debug
   ```
   You should see: `Debugger listening on ws://127.0.0.1:9229/...`

2. **In VS Code:**
   - Press `F5` or go to Run and Debug panel
   - Select **"Attach to NestJS"** from the dropdown
   - Press `F5` to attach

3. **Set breakpoints** and make API requests

**Advantage:** You can restart the server without restarting the debugger.

### Method 3: Direct Launch

Alternative launch method that directly runs NestJS CLI.

1. **Set breakpoints** in your code
2. **Press `F5`** and select **"Debug NestJS (Direct)"**
3. **Wait for server to start** (check terminal output)
4. **Make API requests** to trigger breakpoints

---

## Command Line Debugging

### Start Server in Debug Mode

```bash
npm run start:debug
```

This starts the server with Node.js inspector on port 9229.

### Connect Chrome DevTools

1. Start server: `npm run start:debug`
2. Open Chrome and go to: `chrome://inspect`
3. Click "Open dedicated DevTools for Node"
4. You can now set breakpoints, inspect variables, and debug in Chrome

### Manual Debug Start

```bash
node --inspect-brk=9229 node_modules/@nestjs/cli/bin/nest.js start --watch
```

---

## Logging and Console Debugging

### Add Console Logs

Add `console.log()` statements in your code:

```typescript
async findAll(tenantId: number) {
  console.log('🔍 Finding users for tenant:', tenantId);
  const users = await this.prisma.user.findMany({
    where: { tenantId },
    // ...
  });
  console.log('✅ Found users:', users.length);
  return users;
}
```

### Use NestJS Logger

For better logging in production:

```typescript
import { Logger } from '@nestjs/common';

export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  async findAll(tenantId: number) {
    this.logger.log(`Finding users for tenant: ${tenantId}`);
    // ...
    this.logger.debug('Query result:', users);
    return users;
  }
}
```

### Enable Prisma Query Logging

Edit `src/core/prisma/prisma.service.ts`:

```typescript
constructor() {
  this.prisma = new PrismaClient({
    log: [
      { level: 'query', emit: 'event' },
      { level: 'error', emit: 'stdout' },
      { level: 'warn', emit: 'stdout' },
    ],
  });

  // Log all queries
  this.prisma.$on('query', (e) => {
    console.log('Query: ' + e.query);
    console.log('Params: ' + e.params);
    console.log('Duration: ' + e.duration + 'ms');
  });
}
```

---

## Database Debugging

### Test Database Connection

```bash
npm run debug:db
```

This will:
- Check environment variables
- Verify database file exists
- Test Prisma Client connection
- List all tables

### Open Prisma Studio

```bash
npm run prisma:studio
```

Opens a visual database browser at `http://localhost:5555`

### Debug Prisma Studio

```bash
npm run debug:studio
```

Shows detailed startup information and errors.

### Check Database Schema

```bash
npx prisma validate
npx prisma db pull
```

---

## API Testing

### Using VS Code REST Client

Create `backend-prisma/requests.http`:

```http
### Get all users
GET http://localhost:3000/api/users
Authorization: Bearer YOUR_JWT_TOKEN

### Create user
POST http://localhost:3000/api/users
Content-Type: application/json
Authorization: Bearer YOUR_JWT_TOKEN

{
  "email": "test@example.com",
  "name": "Test User"
}
```

### Using cURL

```bash
# Get users
curl http://localhost:3000/api/users \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Create user
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"email": "test@example.com", "name": "Test User"}'
```

### Using Postman

1. Import collection or create requests manually
2. Set base URL: `http://localhost:3000/api`
3. Add Authorization header with JWT token
4. Make requests and check responses

---

## Debugging Tips

### 1. Set Breakpoints

- **Red circle** = Active breakpoint (will pause execution)
- **Gray circle** = Unverified breakpoint (code may not be reached)
- **Hollow circle** = Conditional breakpoint

### 2. Debug Console

When paused at a breakpoint:
- **Hover** over variables to see values
- **Use Debug Console** to evaluate expressions
- **Watch** panel to monitor specific variables
- **Call Stack** to see execution path

### 3. Step Through Code

- **F10** = Step Over (execute current line)
- **F11** = Step Into (enter function)
- **Shift+F11** = Step Out (exit function)
- **F5** = Continue (resume execution)

### 4. Conditional Breakpoints

Right-click on breakpoint → Edit Breakpoint → Add condition:
```
tenantId === 1
```

### 5. Logpoints

Right-click on line → Add Logpoint:
```
User ID: {userId}, Tenant: {tenantId}
```

This logs without modifying code.

---

## Common Issues

### Breakpoints Not Hitting

**Solution 1:** Verify source maps
- Check `tsconfig.json` has `"sourceMap": true` ✅
- Rebuild: `npm run build`

**Solution 2:** Check file paths
- Set breakpoints in `src/` files, not `dist/` files
- Ensure you're editing the correct file

**Solution 3:** Restart debugger
- Stop debugger (Shift+F5)
- Restart server
- Reattach debugger

**Solution 4:** Check if code is running
- Add `console.log()` to verify function is called
- If log appears but breakpoint doesn't, it's a source map issue

### Port Already in Use

```bash
# Windows PowerShell
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess | Stop-Process

# Or use the kill-port script
npm run kill:port
```

### Debugger Not Attaching

1. Verify port 9229 is listening:
   ```bash
   # Windows
   netstat -ano | findstr :9229
   ```

2. Check if another debugger is attached
3. Restart VS Code
4. Try "Attach to NestJS" instead of "Launch"

### Database Connection Issues

1. Check `.env` file exists and has `DATABASE_URL`
2. Verify database file exists: `prisma/dev.db`
3. Run: `npm run debug:db`
4. Check Prisma Client is generated: `npm run prisma:generate`

### TypeScript Errors

```bash
# Check for TypeScript errors
npx tsc --noEmit

# Fix linting issues
npm run lint
```

---

## Quick Reference

| Task | Command |
|------|---------|
| Start debug server | `npm run start:debug` |
| Start dev server | `npm run start:dev` |
| Build project | `npm run build` |
| Test database | `npm run debug:db` |
| Open Prisma Studio | `npm run prisma:studio` |
| Generate Prisma Client | `npm run prisma:generate` |
| Run migrations | `npm run prisma:migrate` |

---

## Debugging Workflow

1. **Set breakpoint** in the code you want to debug
2. **Start debugger** (F5 → Select configuration)
3. **Make API request** (via Postman, cURL, or frontend)
4. **Inspect variables** when execution pauses
5. **Step through code** to understand flow
6. **Fix issues** and restart debugger

---

## Advanced Debugging

### Debug Specific Test

1. Set breakpoint in test file
2. Select "Debug Current Jest Test" configuration
3. Press F5

### Debug with Environment Variables

Create `.vscode/launch.json` entry with custom env:

```json
{
  "env": {
    "NODE_ENV": "development",
    "PORT": "3001",
    "DATABASE_URL": "file:./prisma/dev.db"
  }
}
```

### Network Debugging

Use browser DevTools Network tab or:
- VS Code REST Client extension
- Postman
- cURL with verbose: `curl -v ...`

---

## Need Help?

If debugging isn't working:

1. Check VS Code Debug Console for errors
2. Verify Node.js version: `node --version`
3. Check NestJS CLI version: `npx nest --version`
4. Review existing guides:
   - `VSCODE_DEBUG_GUIDE.md`
   - `DEBUG_GUIDE.md`
   - `DEBUG_BREAKPOINT_FIX.md`

---

Happy Debugging! 🐛🔍

