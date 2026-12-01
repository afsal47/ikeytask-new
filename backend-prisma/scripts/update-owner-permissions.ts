/**
 * Script to immediately update all Owner roles with missing permissions
 * Run this with: npx ts-node scripts/update-owner-permissions.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function updateOwnerPermissions() {
  try {
    console.log('🔍 Checking Owner roles for missing permissions...');

    // Get all Owner roles (both global and workspace-specific)
    const ownerRoles = await prisma.role.findMany({
      where: {
        name: 'Owner',
        status: 'Active',
      },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    if (ownerRoles.length === 0) {
      console.log('ℹ️  No Owner roles found');
      return;
    }

    console.log(`Found ${ownerRoles.length} Owner role(s)`);

    // Get all permissions
    const allPermissions = await prisma.permission.findMany();
    console.log(`Total permissions in system: ${allPermissions.length}`);

    let totalAdded = 0;
    for (const ownerRole of ownerRoles) {
      const currentPermissionIds = ownerRole.rolePermissions.map((rp) => rp.permissionId);
      const missingPermissions = allPermissions.filter(
        (perm) => !currentPermissionIds.includes(perm.id),
      );

      if (missingPermissions.length > 0) {
        console.log(
          `\n📝 Owner role (ID: ${ownerRole.id}, workspaceId: ${ownerRole.workspaceId}) is missing ${missingPermissions.length} permission(s):`,
        );
        missingPermissions.forEach((perm) => {
          console.log(`   - ${perm.code} (${perm.name})`);
        });

        // Add missing permissions
        await prisma.rolePermission.createMany({
          data: missingPermissions.map((perm) => ({
            roleId: ownerRole.id,
            permissionId: perm.id,
          })),
          skipDuplicates: true,
        });
        totalAdded += missingPermissions.length;
        console.log(`✅ Added ${missingPermissions.length} missing permissions`);
      } else {
        console.log(
          `✅ Owner role (ID: ${ownerRole.id}, workspaceId: ${ownerRole.workspaceId}) already has all permissions`,
        );
      }
    }

    if (totalAdded > 0) {
      console.log(`\n🎉 Successfully updated ${ownerRoles.length} Owner role(s) with ${totalAdded} new permission(s)`);
    } else {
      console.log(`\n✅ All ${ownerRoles.length} Owner role(s) already have all permissions`);
    }
  } catch (error) {
    console.error('❌ Error updating Owner permissions:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
updateOwnerPermissions()
  .then(() => {
    console.log('\n✅ Script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Script failed:', error);
    process.exit(1);
  });

