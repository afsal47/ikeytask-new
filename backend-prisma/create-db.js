/**
 * Script to automatically create the PostgreSQL database
 * This connects to the default 'postgres' database and creates 'ikey_task'
 */

const { Client } = require('pg');
require('dotenv').config();

async function createDatabase() {
  // Parse the DATABASE_URL to extract connection details
  const dbUrl = process.env.DATABASE_URL;
  
  if (!dbUrl) {
    console.error('❌ DATABASE_URL not found in .env file');
    process.exit(1);
  }

  // Extract database name from URL
  const urlMatch = dbUrl.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/([^?]+)/);
  
  if (!urlMatch) {
    console.error('❌ Invalid DATABASE_URL format');
    console.error('Expected format: postgresql://user:password@host:port/database');
    process.exit(1);
  }

  const [, user, password, host, port, databaseName] = urlMatch;

  // Connect to the default 'postgres' database to create our target database
  const adminClient = new Client({
    user,
    password,
    host,
    port: parseInt(port),
    database: 'postgres', // Connect to default postgres database
  });

  try {
    console.log('🔌 Connecting to PostgreSQL...');
    await adminClient.connect();
    console.log('✅ Connected to PostgreSQL');

    // Check if database already exists
    const checkResult = await adminClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [databaseName]
    );

    if (checkResult.rows.length > 0) {
      console.log(`ℹ️  Database '${databaseName}' already exists`);
    } else {
      console.log(`📦 Creating database '${databaseName}'...`);
      await adminClient.query(`CREATE DATABASE "${databaseName}"`);
      console.log(`✅ Database '${databaseName}' created successfully!`);
    }

    await adminClient.end();
    console.log('\n🎉 Setup complete! You can now run migrations:');
    console.log('   npx prisma generate');
    console.log('   npx prisma migrate reset');
  } catch (error) {
    console.error('❌ Error creating database:', error.message);
    
    if (error.code === '28P01') {
      console.error('\n💡 Authentication failed. Please check:');
      console.error('   1. Your PostgreSQL username and password in .env');
      console.error('   2. That PostgreSQL service is running');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('\n💡 Connection refused. Please check:');
      console.error('   1. PostgreSQL service is running');
      console.error('   2. Host and port are correct in .env');
    }
    
    await adminClient.end();
    process.exit(1);
  }
}

createDatabase();
