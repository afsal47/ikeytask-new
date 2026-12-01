// Prisma Studio Debug Script
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Load .env file
try {
  require('dotenv').config();
} catch (e) {
  // dotenv not installed, continue without it
}

console.log('=== Prisma Studio Debug ===\n');

// Check prerequisites
console.log('1. Environment Check:');
console.log('   Current directory:', process.cwd());
console.log('   Node version:', process.version);
console.log('   Platform:', process.platform);
console.log('');

// Check .env file
console.log('2. Configuration Check:');
const envPath = path.join(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  console.log('   ✓ .env exists');
  const envContent = fs.readFileSync(envPath, 'utf8');
  require('dotenv').config();
  console.log('   DATABASE_URL:', process.env.DATABASE_URL || 'NOT SET');
} else {
  console.log('   ✗ .env not found');
}
console.log('');

// Check Prisma schema
console.log('3. Prisma Schema Check:');
const schemaPath = path.join(process.cwd(), 'prisma', 'schema.prisma');
if (fs.existsSync(schemaPath)) {
  console.log('   ✓ schema.prisma exists');
} else {
  console.log('   ✗ schema.prisma not found');
}
console.log('');

// Check database file
console.log('4. Database File Check:');
const dbUrl = process.env.DATABASE_URL || 'file:./prisma/dev.db';
let dbPath = dbUrl.replace(/^file:/, '');
if (dbPath.startsWith('./') || !path.isAbsolute(dbPath)) {
  dbPath = path.resolve(process.cwd(), dbPath);
}
console.log('   Database path:', dbPath);
console.log('   Exists:', fs.existsSync(dbPath) ? '✓ YES' : '✗ NO');
console.log('');

// Try to start Prisma Studio with verbose output
console.log('5. Starting Prisma Studio with debug output...\n');
console.log('   Command: npx prisma studio');
console.log('   Working directory:', process.cwd());
console.log('   Environment:', JSON.stringify({
  DATABASE_URL: process.env.DATABASE_URL,
  NODE_ENV: process.env.NODE_ENV
}, null, 2));
console.log('');

const studio = spawn('npx', ['prisma', 'studio'], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    DEBUG: 'prisma:*',
    NODE_ENV: 'development'
  },
  stdio: 'inherit',
  shell: true
});

studio.on('error', (error) => {
  console.error('Failed to start Prisma Studio:', error);
  process.exit(1);
});

studio.on('exit', (code) => {
  console.log(`\nPrisma Studio exited with code ${code}`);
  process.exit(code);
});

// Handle Ctrl+C
process.on('SIGINT', () => {
  console.log('\n\nStopping Prisma Studio...');
  studio.kill();
  process.exit(0);
});
