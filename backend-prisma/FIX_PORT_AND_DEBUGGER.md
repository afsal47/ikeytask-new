# Fix Port 8080 In Use & Debugger Issues

## Problem 1: Port 8080 Already In Use

### Quick Fix:

**Option 1: Use the Windows batch file (Easiest)**
```cmd
cd backend-prisma
kill-port-windows.bat 8080
```

**Option 2: Use PowerShell script**
```powershell
cd backend-prisma
.\kill-port-windows.ps1 8080
```

**Option 3: Manual kill (Windows PowerShell)**
```powershell
# Find and kill in one command
Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess | ForEach-Object { Stop-Process -Id $_ -Force }
```

**Option 4: Manual kill (Command Prompt)**
```cmd
# Find the process
netstat -ano | findstr :8080

# Kill it (replace <PID> with the number from above)
taskkill /PID <PID> /F
```

**Option 3: Manual kill (WSL/Linux)**
```bash
# Find the process
lsof -i :8080
# or
ss -tlnp | grep :8080

# Kill it (replace <PID> with the number from above)
kill -9 <PID>
```

**Option 4: Change the port**
Edit `backend-prisma/.env`:
```env
PORT=3000
```
Then restart your application.

## Problem 2: Debugger Not Working

### Solution: Use VS Code Debug Configuration

I've created a `.vscode/launch.json` file with two debug configurations:

### Method 1: Direct Launch (Easiest)

1. **Open VS Code** in the `backend-prisma` folder
2. **Go to Run and Debug** (Ctrl+Shift+D or F5)
3. **Select "Debug NestJS"** from the dropdown
4. **Press F5** or click the green play button
5. **Set breakpoints** in your code (red dots in the gutter)
6. **Make requests** to your API - breakpoints should hit!

### Method 2: Attach to Running Process

1. **Start the server in debug mode** (in terminal):
   ```powershell
   cd backend-prisma
   npm run start:debug
   ```
   You should see: `Debugger listening on ws://127.0.0.1:9229/...`

2. **In VS Code:**
   - Go to Run and Debug (Ctrl+Shift+D)
   - Select **"Attach to NestJS"** from dropdown
   - Press F5 to attach

3. **Set breakpoints** and make requests

### Verify Debugger is Working

1. **Set a breakpoint** in `src/modules/auth/auth.service.ts` (any line)
2. **Start debugging** (Method 1 or 2 above)
3. **Make a request** to your API
4. **VS Code should pause** at your breakpoint

### Troubleshooting Debugger

**Breakpoints show as gray/unverified:**
- Make sure `tsconfig.json` has `"sourceMap": true` ✅
- Rebuild: `npm run build`
- Restart the debugger

**Debugger won't attach:**
- Make sure port 9229 is not blocked
- Check that `npm run start:debug` shows the debugger listening message
- Try restarting VS Code

**Port 8080 still in use:**
- Run `npm run kill:port` again
- Or change PORT in `.env` to a different number (e.g., 3000, 3001)

## Quick Test

1. **Kill any process on port 8080:**
   ```powershell
   npm run kill:port
   ```

2. **Start debugging:**
   - Press F5 in VS Code
   - Select "Debug NestJS"
   - Wait for server to start

3. **Set a breakpoint** in `src/main.ts` at line 25

4. **The breakpoint should hit** when the server starts!

## Notes

- The debugger uses port **9229** (Node.js inspector port)
- Your app runs on port **8080** (or whatever PORT is in .env)
- Make sure both ports are available
- Source maps are enabled, so breakpoints in TypeScript files work
