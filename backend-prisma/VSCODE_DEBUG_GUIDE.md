# VS Code Debugging Guide for NestJS

## Problem: Breakpoints Not Hitting

If your breakpoints aren't being hit, follow these steps:

## Method 1: Attach Debugger (Recommended)

1. **Stop any running server** (if running)

2. **Open a terminal in VS Code** and run:
   ```bash
   npm run start:debug
   ```
   You should see output like:
   ```
   Debugger listening on ws://127.0.0.1:9229/...
   ```

3. **In VS Code:**
   - Press `F5` or go to Run and Debug panel
   - Select **"Attach to NestJS"** from the dropdown
   - Press `F5` to attach

4. **Set your breakpoint** in `src/modules/auth/auth.service.ts` at line 123

5. **Make a request** to `http://localhost:3000/api/auth/register-tenant`

## Method 2: Direct Launch (Alternative)

1. **Set your breakpoint** in `src/modules/auth/auth.service.ts` at line 123

2. **In VS Code:**
   - Press `F5` or go to Run and Debug panel
   - Select **"Debug NestJS (Direct)"** from the dropdown
   - Press `F5` to start

3. **Wait for the server to start** (check the terminal output)

4. **Make a request** to `http://localhost:3000/api/auth/register-tenant`

## Troubleshooting

### Breakpoints Still Not Hitting?

1. **Verify source maps are enabled:**
   - Check `tsconfig.json` has `"sourceMap": true` ✅ (already set)

2. **Check if the code is actually running:**
   - Add a `console.log()` at line 123 to verify the function is being called
   - If console.log works but breakpoint doesn't, it's a source map issue

3. **Verify the debugger is attached:**
   - Look for the debug toolbar at the top of VS Code
   - Check the Debug Console for any errors

4. **Try unverified breakpoints:**
   - If your breakpoint shows as a gray circle, it means VS Code can't verify it
   - This usually means the source maps aren't matching
   - Try rebuilding: `npm run build` then restart debug

5. **Check the file path:**
   - Make sure you're setting breakpoints in `src/modules/auth/auth.service.ts`
   - Not in `dist/modules/auth/auth.service.js`

6. **Restart VS Code:**
   - Sometimes the debugger needs a fresh start

### Verify Debug Port

Check if port 9229 is being used:
```bash
# Linux/WSL
lsof -i :9229
# or
netstat -tulpn | grep 9229
```

If nothing is listening on 9229, the debugger isn't starting correctly.

### Manual Debug Start

If automatic methods don't work, start manually:

```bash
node --inspect-brk=9229 node_modules/@nestjs/cli/bin/nest.js start --watch
```

Then use "Attach to NestJS" configuration.

## Quick Test

1. Set breakpoint at line 123 in `auth.service.ts`
2. Start debugger with "Attach to NestJS" (after running `npm run start:debug`)
3. Send POST request:
   ```bash
   curl -X POST http://localhost:3000/api/auth/register-tenant \
     -H "Content-Type: application/json" \
     -d '{
       "tenantCode": "TEST",
       "tenantName": "Test Tenant",
       "email": "test@test.com",
       "adminName": "Admin",
       "adminEmail": "admin@test.com",
       "adminPassword": "password123"
     }'
   ```

The debugger should pause at line 123!
