"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function addTodosPermissionsToAdmin() {
    console.log('🔄 Adding todos permissions to Admin role...');
    try {
        const todosPermissions = await prisma.permission.findMany({
            where: {
                code: {
                    startsWith: 'todos',
                },
            },
        });
        console.log(`Found ${todosPermissions.length} todos permissions:`, todosPermissions.map(p => p.code));
        if (todosPermissions.length === 0) {
            console.log('❌ No todos permissions found. Please run seed first.');
            return;
        }
        const tenants = await prisma.tenant.findMany();
        for (const tenant of tenants) {
            const adminRole = await prisma.role.findFirst({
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
                console.log(`⚠️  No Admin role found for tenant ${tenant.tenantName}`);
                continue;
            }
            const currentPermissionCodes = adminRole.rolePermissions.map(rp => rp.permission.code);
            const missingPermissions = todosPermissions.filter(perm => !currentPermissionCodes.includes(perm.code));
            if (missingPermissions.length > 0) {
                await prisma.rolePermission.createMany({
                    data: missingPermissions.map(perm => ({
                        roleId: adminRole.id,
                        permissionId: perm.id,
                    })),
                    skipDuplicates: true,
                });
                console.log(`✅ Added ${missingPermissions.length} todos permissions to Admin role in tenant ${tenant.tenantName}`);
            }
            else {
                console.log(`✅ Admin role in tenant ${tenant.tenantName} already has all todos permissions`);
            }
        }
        console.log('🎉 Completed!');
    }
    catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
    finally {
        await prisma.$disconnect();
    }
}
addTodosPermissionsToAdmin();
//# sourceMappingURL=add-todos-permissions-to-admin.js.map