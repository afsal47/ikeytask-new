"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function assignRolesToUsers() {
    console.log('🔄 Starting role assignment migration...');
    try {
        const usersWithoutRoles = await prisma.user.findMany({
            where: {
                roleId: null,
            },
            include: {
                tenant: true,
            },
        });
        console.log(`Found ${usersWithoutRoles.length} users without roles`);
        for (const user of usersWithoutRoles) {
            let adminRole = await prisma.role.findFirst({
                where: {
                    tenantId: user.tenantId,
                    name: 'Admin',
                },
            });
            if (!adminRole) {
                const allPermissions = await prisma.permission.findMany();
                adminRole = await prisma.role.create({
                    data: {
                        tenantId: user.tenantId,
                        name: 'Admin',
                        description: 'Administrator with full system access',
                        status: 'Active',
                        rolePermissions: {
                            create: allPermissions.map(perm => ({
                                permissionId: perm.id,
                            })),
                        },
                    },
                });
                console.log(`✅ Created Admin role for tenant ${user.tenant.tenantName}`);
            }
            await prisma.user.update({
                where: { id: user.id },
                data: {
                    roleId: adminRole.id,
                },
            });
            console.log(`✅ Assigned Admin role to user ${user.email}`);
        }
        console.log('🎉 Migration completed successfully!');
    }
    catch (error) {
        console.error('❌ Migration failed:', error);
        throw error;
    }
    finally {
        await prisma.$disconnect();
    }
}
assignRolesToUsers();
//# sourceMappingURL=assign-roles-to-users.js.map