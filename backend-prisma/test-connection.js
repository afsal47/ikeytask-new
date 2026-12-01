/**
 * Test PostgreSQL connection with different credentials
 * This helps identify the correct username/password
 */

const { Client } = require('pg');
require('dotenv').config();

async function testConnection() {
  console.log('🔍 Testing PostgreSQL connection...\n');
  
  // Try to get connection details from .env
  const dbUrl = process.env.DATABASE_URL;
  
  if (!dbUrl) {
    console.error('❌ DATABASE_URL not found in .env file');
    return;
  }

  const urlMatch = dbUrl.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/([^?]+)/);
  
  if (!urlMatch) {
    console.error('❌ Invalid DATABASE_URL format');
    return;
  }

  const [, user, password, host, port, databaseName] = urlMatch;

  console.log('📋 Connection Details:');
  console.log(`   Host: ${host}`);
  console.log(`   Port: ${port}`);
  console.log(`   Username: ${user}`);
  console.log(`   Password: ${'*'.repeat(password.length)}`);
  console.log(`   Database: ${databaseName}\n`);

  // Try connecting to the default postgres database first
  const client = new Client({
    user,
    password,
    host,
    port: parseInt(port),
    database: 'postgres',
  });

  try {
    console.log('🔌 Attempting to connect...');
    await client.connect();
    console.log('✅ Connection successful!\n');
    console.log('💡 Your credentials are correct. The issue might be:');
    console.log('   1. The database name in .env');
    console.log('   2. PostgreSQL service not running');
    console.log('   3. Firewall blocking the connection\n');
    
    // Test if we can list databases
    const result = await client.query('SELECT datname FROM pg_database WHERE datistemplate = false');
    console.log('📦 Available databases:');
    result.rows.forEach(row => {
      console.log(`   - ${row.datname}`);
    });
    
    await client.end();
  } catch (error) {
    console.error('❌ Connection failed!\n');
    console.error(`Error: ${error.message}\n`);
    
    if (error.code === '28P01') {
      console.error('💡 Password authentication failed. This means:');
      console.error('   - The username might be wrong');
      console.error('   - The password is definitely wrong');
      console.error('\n📝 To fix this:');
      console.error('   1. Open pgAdmin');
      console.error('   2. Check what password you use to connect');
      console.error('   3. Update the .env file with that password');
      console.error('   4. Or reset your PostgreSQL password\n');
      console.error('🔧 To reset PostgreSQL password:');
      console.error('   Option A: Use pgAdmin to change password');
      console.error('   Option B: Edit pg_hba.conf to allow local connections without password');
      console.error('   Option C: Use Windows Services to reset (advanced)');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('💡 Connection refused. This means:');
      console.error('   - PostgreSQL service is not running');
      console.error('   - Wrong host or port\n');
      console.error('🔧 To fix:');
      console.error('   1. Open Services (Win + R, type: services.msc)');
      console.error('   2. Find "postgresql-x64-XX" service');
      console.error('   3. Right-click → Start');
    } else {
      console.error('💡 Unexpected error. Check:');
      console.error('   - PostgreSQL is installed correctly');
      console.error('   - Service is running');
      console.error('   - Firewall settings');
    }
    
    await client.end();
  }
}

testConnection();
