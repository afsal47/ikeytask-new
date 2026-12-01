// Database Connection Debugging Script
const { PrismaClient } = require('@prisma/client');
const path = require('path');
const fs = require('fs');

console.log('=== Database Connection Debug ===\n');

// 1. Check environment variables
console.log('1. Environment Variables:');
console.log('   DATABASE_URL:', process.env.DATABASE_URL || 'NOT SET');
console.log('   NODE_ENV:', process.env.NODE_ENV || 'NOT SET');
console.log('   Current working directory:', process.cwd());
console.log('');

// 2. Check .env file
console.log('2. .env File Check:');
const envPath = path.join(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  console.log('   ✓ .env file exists at:', envPath);
  const envContent = fs.readFileSync(envPath, 'utf8');
  const dbUrlMatch = envContent.match(/DATABASE_URL\s*=\s*["']?([^"'\n]+)["']?/);
  if (dbUrlMatch) {
    console.log('   ✓ DATABASE_URL found in .env:', dbUrlMatch[1]);
  } else {
    console.log('   ✗ DATABASE_URL not found in .env');
  }
} else {
  console.log('   ✗ .env file NOT found at:', envPath);
}
console.log('');

// 3. Parse database path
console.log('3. Database Path Analysis:');
const dbUrl = process.env.DATABASE_URL || 'file:./prisma/dev.db';
let dbPath = dbUrl.replace(/^file:/, '');

// Handle relative paths
if (dbPath.startsWith('./') || !path.isAbsolute(dbPath)) {
  dbPath = path.resolve(process.cwd(), dbPath);
}

console.log('   Original URL:', dbUrl);
console.log('   Resolved path:', dbPath);
console.log('   Path exists:', fs.existsSync(dbPath) ? '✓ YES' : '✗ NO');
if (fs.existsSync(dbPath)) {
  const stats = fs.statSync(dbPath);
  console.log('   File size:', (stats.size / 1024).toFixed(2), 'KB');
  console.log('   Is file:', stats.isFile() ? '✓ YES' : '✗ NO');
  console.log('   Is readable:', fs.accessSync(dbPath, fs.constants.R_OK) ? '✓ YES' : '✗ NO');
} else {
  console.log('   ✗ Database file does not exist!');
  console.log('   Expected location:', dbPath);
  
  // Check if parent directory exists
  const parentDir = path.dirname(dbPath);
  console.log('   Parent directory:', parentDir);
  console.log('   Parent exists:', fs.existsSync(parentDir) ? '✓ YES' : '✗ NO');
}
console.log('');

// 4. Try Prisma connection
console.log('4. Prisma Client Connection Test:');
async function testConnection() {
  try {
    const prisma = new PrismaClient({
      log: ['query', 'error', 'warn'],
    });
    
    console.log('   Attempting to connect...');
    await prisma.$connect();
    console.log('   ✓ Connection successful!');
    
    // Try a simple query
    console.log('   Testing query...');
    const tenantCount = await prisma.tenant.count();
    console.log('   ✓ Query successful!');
    console.log('   Tenant count:', tenantCount);
    
    // List all tables
    const tables = await prisma.$queryRaw`
      SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;
    `;
    console.log('   Tables in database:', tables.length);
    tables.forEach((table, i) => {
      console.log(`     ${i + 1}. ${table.name}`);
    });
    
    await prisma.$disconnect();
    console.log('   ✓ Disconnected successfully');
  } catch (error) {
    console.log('   ✗ Connection failed!');
    console.log('   Error:', error.message);
    console.log('   Error code:', error.code);
    console.log('   Full error:', error);
  }
}

testConnection().then(() => {
  console.log('\n=== Debug Complete ===');
  process.exit(0);
}).catch((error) => {
  console.error('\n=== Debug Failed ===');
  console.error(error);
  process.exit(1);
});
