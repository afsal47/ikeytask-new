/**
 * Test Prisma connection and verify tables are accessible
 */

const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const prisma = new PrismaClient();

async function testConnection() {
  try {
    console.log('🔌 Testing Prisma connection...\n');
    
    // Test 1: Check if we can connect
    await prisma.$connect();
    console.log('✅ Prisma connected successfully\n');
    
    // Test 2: Try to query tenants table
    console.log('📦 Testing tenants table...');
    try {
      const tenantCount = await prisma.tenant.count();
      console.log(`✅ Tenants table accessible (${tenantCount} records)\n`);
    } catch (error) {
      console.error('❌ Error accessing tenants table:', error.message);
      console.error('   Full error:', error);
    }
    
    // Test 3: Try to query users table
    console.log('📦 Testing users table...');
    try {
      const userCount = await prisma.user.count();
      console.log(`✅ Users table accessible (${userCount} records)\n`);
    } catch (error) {
      console.error('❌ Error accessing users table:', error.message);
    }
    
    // Test 4: Try to query tasks table
    console.log('📦 Testing tasks table...');
    try {
      const taskCount = await prisma.task.count();
      console.log(`✅ Tasks table accessible (${taskCount} records)\n`);
    } catch (error) {
      console.error('❌ Error accessing tasks table:', error.message);
    }
    
    // Test 5: List all tables Prisma knows about
    console.log('📋 Prisma Client models available:');
    const models = Object.keys(prisma).filter(key => !key.startsWith('$') && !key.startsWith('_'));
    models.forEach(model => {
      console.log(`   - ${model}`);
    });
    
    await prisma.$disconnect();
    console.log('\n✅ All tests completed');
    
  } catch (error) {
    console.error('❌ Connection error:', error.message);
    console.error('   Full error:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

testConnection();
