/**
 * Reset migrations for PostgreSQL
 * This script backs up old SQLite migrations and prepares for fresh PostgreSQL migrations
 */

const fs = require('fs');
const path = require('path');

const migrationsDir = path.join(__dirname, 'prisma', 'migrations');
const backupDir = path.join(__dirname, 'prisma', 'migrations_backup_sqlite');

console.log('🔄 Resetting migrations for PostgreSQL...\n');

// Check if migrations directory exists
if (!fs.existsSync(migrationsDir)) {
  console.log('❌ Migrations directory not found!');
  process.exit(1);
}

// Create backup
if (fs.existsSync(backupDir)) {
  console.log('⚠️  Backup directory already exists. Skipping backup.');
} else {
  console.log('📦 Creating backup of old SQLite migrations...');
  fs.mkdirSync(backupDir, { recursive: true });
  
  // Copy migration_lock.toml
  const lockFile = path.join(migrationsDir, 'migration_lock.toml');
  if (fs.existsSync(lockFile)) {
    fs.copyFileSync(lockFile, path.join(backupDir, 'migration_lock.toml'));
  }
  
  console.log('✅ Backup created at:', backupDir);
}

// Remove old migrations
console.log('\n🗑️  Removing old SQLite migrations...');

const entries = fs.readdirSync(migrationsDir, { withFileTypes: true });

entries.forEach(entry => {
  const fullPath = path.join(migrationsDir, entry.name);
  
  if (entry.isDirectory()) {
    console.log(`   Removing: ${entry.name}/`);
    fs.rmSync(fullPath, { recursive: true, force: true });
  } else if (entry.name === 'migration_lock.toml') {
    console.log(`   Removing: ${entry.name}`);
    fs.unlinkSync(fullPath);
  }
});

console.log('✅ Old migrations removed\n');

console.log('📝 Next steps:');
console.log('   1. Run: npx prisma migrate dev --name init_postgresql');
console.log('   2. This will create a fresh PostgreSQL migration\n');

console.log('💡 Your old SQLite migrations are backed up at:');
console.log(`   ${backupDir}\n`);
