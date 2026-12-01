# Fix Breakpoints Not Hitting

## Quick Checklist

### 1. Verify Breakpoint Location
- ✅ Set breakpoint in `src/modules/auth/auth.service.ts` (NOT in `dist/`)
- ✅ Breakpoint should be a **red filled circle**, not gray
- ✅ Set it on an executable line (not on comments or empty lines)

### 2. Check Debugger is Running
- Look for the debug toolbar at the top of VS Code
- Should show: "Debug NestJS" or "Attach to NestJS" with a pause button
- If you see "No Configurations", reload VS Code window

### 3. Verify Server is in Debug Mode
When you run `npm run start:debug`, you should see:
```
Debugger listening on ws://127.0.0.1:9229/...
For help, see: https://nodejs.org/en/docs/inspector
```

If you DON'T see this, the server is NOT in debug mode!

### 4. Check Port 9229
The debugger uses port 9229. Make sure nothing else is using it:
```bash
# Check if port 9229 is in use
netstat -ano | findstr :9229
```

### 5. Rebuild and Restart
Sometimes source maps get out of sync:
```bash
# Stop the server (Ctrl+C)
npm run build
npm run start:debug
```

### 6. Verify Source Maps
Check that `dist/` folder has `.map` files:
```bash
ls dist/modules/auth/auth.service.js.map
```

If `.map` files don't exist, source maps aren't being generated.

### 7. Test with Console.log First
Add a console.log to verify the code is running:
```typescript
async login(loginDto: LoginDto) {
  console.log('LOGIN CALLED - DEBUG TEST'); // Add this
  const user = await this.validateUser(loginDto.tenantCode, loginDto.email, loginDto.password);
  // ...
}
```

If you see the console.log but breakpoint doesn't hit, it's a source map issue.

### 8. Check VS Code Debug Console
Look at the Debug Console (bottom panel) for any errors like:
- "Source map not found"
- "Breakpoint ignored because..."

### 9. Try Unverified Breakpoint
If breakpoint is gray (unverified):
- Right-click the breakpoint
- Select "Edit Breakpoint"
- Check "Allow Breakpoints Everywhere"

### 10. Restart Everything
1. Stop the server (Ctrl+C)
2. Close VS Code completely
3. Reopen VS Code in the `backend-prisma` folder
4. Start debug again

## Common Issues

### Issue: Breakpoint is Gray
**Solution:** The file might not be loaded yet, or source maps aren't matching. Try:
- Rebuild: `npm run build`
- Restart debugger
- Set breakpoint after server starts

### Issue: "No Configurations" in Dropdown
**Solution:** 
- Make sure you're in the `backend-prisma` folder (not parent folder)
- Reload VS Code window: `Ctrl+Shift+P` → "Developer: Reload Window"

### Issue: Server Starts But Debugger Doesn't Attach
**Solution:**
- Check port 9229 is listening
- Try "Attach to NestJS" instead of "Debug NestJS"
- Make sure you started server with `npm run start:debug`

### Issue: Breakpoint Hits But Wrong File
**Solution:** You might be looking at `dist/` file. Always set breakpoints in `src/` files.

## Step-by-Step Test

1. **Open:** `src/modules/auth/auth.service.ts`
2. **Set breakpoint** at line 58: `const user = await this.validateUser(...)`
3. **Start debug:** Press F5, select "Debug NestJS"
4. **Wait** for server to start (see "Debugger listening..." message)
5. **Send request** from Postman: `POST http://localhost:8080/api/auth/login`
6. **Check VS Code** - should pause at breakpoint

If still not working, check the Debug Console for error messages!
