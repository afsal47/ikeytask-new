/**
 * Kill process running on a specific port
 * Usage: node kill-port.js [port]
 */

const { exec } = require('child_process');
const port = process.argv[2] || '8080';

// Try different methods based on OS
const commands = [
  // Windows (PowerShell)
  `powershell -Command "Get-NetTCPConnection -LocalPort ${port} -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess | ForEach-Object { Stop-Process -Id $_ -Force }"`,
  
  // Linux/WSL (lsof)
  `lsof -ti:${port} | xargs kill -9 2>/dev/null`,
  
  // Linux/WSL (fuser)
  `fuser -k ${port}/tcp 2>/dev/null`,
  
  // Linux/WSL (ss + kill)
  `ss -lptn 'sport = :${port}' | grep -oP 'pid=\\K\\d+' | xargs kill -9 2>/dev/null`,
];

let tried = 0;

function tryKill() {
  if (tried >= commands.length) {
    console.log(`❌ Could not kill process on port ${port}`);
    console.log(`\n💡 Manual steps:`);
    console.log(`   1. Find the process: netstat -ano | findstr :${port} (Windows)`);
    console.log(`   2. Or: lsof -i :${port} (Linux/WSL)`);
    console.log(`   3. Kill it manually using Task Manager or: kill -9 <PID>`);
    process.exit(1);
  }

  const command = commands[tried];
  tried++;

  exec(command, (error, stdout, stderr) => {
    if (error) {
      // Try next method
      tryKill();
      return;
    }

    if (stdout || !stderr) {
      console.log(`✅ Killed process on port ${port}`);
      process.exit(0);
    } else {
      // Try next method
      tryKill();
    }
  });
}

console.log(`🔍 Attempting to kill process on port ${port}...`);
tryKill();
