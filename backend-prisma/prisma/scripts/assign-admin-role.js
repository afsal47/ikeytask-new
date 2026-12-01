"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function assignAdminRole() {
    console.log('🔄 Starting Admin role assignment...');
    try {
        const tenants = await prisma.tenant.findMany();
        for (const tenant of tenants) {
            console.log(`\n📋 Processing tenant: ${tenant.tenantName} (${tenant.tenantCode})`);
            let adminRole = await prisma.role.findFirst({
                where: {
                    tenantId: tenant.id,
                    name: 'Admin',
                },
                include: {
                    rolePermissions: {
                        include: {
                            permission: true,
                        },
                    },
                },
            });
            if (!adminRole) {
                const allPermissions = await prisma.permission.findMany();
                if (allPermissions.length === 0) {
                    console.log('⚠️  No permissions found. Please run seed first: npm run db:seed');
                    continue;
                }
                adminRole = await prisma.role.create({
                    data: {
                        tenantId: tenant.id,
                        name: 'Admin',
                        description: 'Administrator with full system access',
                        status: 'Active',
                        rolePermissions: {
                            create: allPermissions.map(perm => ({
                                permissionId: perm.id,
                            })),
                        },
                    },
                    include: {
                        rolePermissions: {
                            include: {
                                permission: true,
                            },
                        },
                    },
                });
                console.log(`✅ Created Admin role with ${allPermissions.length} permissions`);
            }
            else {
                const allPermissions = await prisma.permission.findMany();
                const currentPermissionIds = adminRole.rolePermissions.map(rp => rp.permissionId);
                const missingPermissions = allPermissions.filter(perm => !currentPermissionIds.includes(perm.id));
                if (missingPermissions.length > 0) {
                    await prisma.rolePermission.createMany({
                        data: missingPermissions.map(perm => ({
                            roleId: adminRole.id,
                            permissionId: perm.id,
                        })),
                        skipDuplicates: true,
                    });
                    console.log(`✅ Added ${missingPermissions.length} missing permissions to Admin role`);
                }
                else {
                    console.log(`✅ Admin role already exists with ${allPermissions.length} permissions`);
                }
            }
            const usersWithoutRoles = await prisma.user.findMany({
                where: {
                    tenantId: tenant.id,
                    roleId: null,
                },
            });
            if (usersWithoutRoles.length > 0) {
                console.log(`📝 Found ${usersWithoutRoles.length} users without roles`);
                for (const user of usersWithoutRoles) {
                    await prisma.user.update({
                        where: { id: user.id },
                        data: {
                            roleId: adminRole.id,
                        },
                    });
                    console.log(`  ✅ Assigned Admin role to user: ${user.email} (${user.userName})`);
                }
            }
            else {
                console.log(`✅ All users already have roles assigned`);
            }
        }
        console.log('\n🎉 Admin role assignment completed successfully!');
        console.log('\n💡 Next steps:');
        console.log('   1. Log out and log back in to get the updated JWT token with permissions');
        console.log('   2. Your user should now have all permissions');
    }
    catch (error) {
        console.error('❌ Failed:', error);
        throw error;
    }
    finally {
        await prisma.$disconnect();
    }
}
assignAdminRole();
//# sourceMappingURL=assign-admin-role.js.map