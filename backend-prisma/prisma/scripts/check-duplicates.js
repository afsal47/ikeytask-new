"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function checkDuplicates() {
    console.log('🔍 Checking for duplicate data...\n');
    try {
        console.log('1. Checking for duplicate emails per tenant...');
        const duplicateEmails = await prisma.$queryRaw `
      SELECT "tenantId", "email", COUNT(*) as count
      FROM "users"
      GROUP BY "tenantId", "email"
      HAVING COUNT(*) > 1
    `;
        if (duplicateEmails.length > 0) {
            console.log('   ❌ Found duplicate emails per tenant:');
            duplicateEmails.forEach((dup) => {
                console.log(`      - Tenant ${dup.tenantId}, Email: ${dup.email} (${dup.count} occurrences)`);
            });
        }
        else {
            console.log('   ✅ No duplicate emails per tenant found');
        }
        console.log('\n2. Checking for duplicate role names per tenant...');
        const duplicateRoles = await prisma.$queryRaw `
      SELECT "tenantId", "name", COUNT(*) as count
      FROM "roles"
      GROUP BY "tenantId", "name"
      HAVING COUNT(*) > 1
    `;
        if (duplicateRoles.length > 0) {
            console.log('   ⚠️  Found duplicate role names per tenant:');
            duplicateRoles.forEach((dup) => {
                console.log(`      - Tenant ${dup.tenantId}, Name: ${dup.name} (${dup.count} occurrences)`);
            });
            console.log('   💡 After migration, these will need workspaceId to differentiate them.');
        }
        else {
            console.log('   ✅ No duplicate role names found');
        }
        console.log('\n3. Checking for duplicate project members...');
        const duplicateProjectMembers = await prisma.$queryRaw `
      SELECT "projectId", "userId", COUNT(*) as count
      FROM "project_members"
      GROUP BY "projectId", "userId"
      HAVING COUNT(*) > 1
    `;
        if (duplicateProjectMembers.length > 0) {
            console.log('   ❌ Found duplicate project members:');
            duplicateProjectMembers.forEach((dup) => {
                console.log(`      - Project ${dup.projectId}, User ${dup.userId} (${dup.count} occurrences)`);
            });
        }
        else {
            console.log('   ✅ No duplicate project members found');
        }
        console.log('\n📊 Summary:');
        const hasIssues = duplicateEmails.length > 0 || duplicateRoles.length > 0 || duplicateProjectMembers.length > 0;
        if (hasIssues) {
            console.log('   ⚠️  Issues found! Please resolve duplicates before running migration.');
            console.log('   💡 You may need to clean up duplicate data or adjust the migration strategy.');
        }
        else {
            console.log('   ✅ No issues found! Safe to proceed with migration.');
        }
    }
    catch (error) {
        console.error('❌ Error checking duplicates:', error);
    }
    finally {
        await prisma.$disconnect();
    }
}
checkDuplicates();
//# sourceMappingURL=check-duplicates.js.map