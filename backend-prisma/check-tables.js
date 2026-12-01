/**
 * Check what tables exist in the PostgreSQL database
 */

const { Client } = require('pg');
require('dotenv').config();

async function checkTables() {
  const dbUrl = process.env.DATABASE_URL;
  
  if (!dbUrl) {
    console.error('❌ DATABASE_URL not found in .env file');
    process.exit(1);
  }

  const urlMatch = dbUrl.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/([^?]+)/);
  
  if (!urlMatch) {
    console.error('❌ Invalid DATABASE_URL format');
    process.exit(1);
  }

  const [, user, password, host, port, databaseName] = urlMatch;

  const client = new Client({
    user,
    password,
    host,
    port: parseInt(port),
    database: databaseName,
  });

  try {
    console.log('🔌 Connecting to PostgreSQL...');
    await client.connect();
    console.log('✅ Connected to PostgreSQL\n');

    // List all tables
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);

    if (result.rows.length === 0) {
      console.log('❌ No tables found in the database!');
      console.log('💡 You need to run: npx prisma db push\n');
    } else {
      console.log(`📦 Found ${result.rows.length} tables:\n`);
      result.rows.forEach((row, index) => {
        console.log(`   ${index + 1}. ${row.table_name}`);
      });
    }

    // Check specifically for tenants table
    const tenantsCheck = result.rows.find(row => row.table_name === 'tenants');
    if (!tenantsCheck) {
      console.log('\n⚠️  WARNING: "tenants" table is missing!');
      console.log('💡 This is why your application is failing.\n');
    } else {
      console.log('\n✅ "tenants" table exists');
    }

    await client.end();
  } catch (error) {
    console.error('❌ Error:', error.message);
    await client.end();
    process.exit(1);
  }
}

checkTables();
