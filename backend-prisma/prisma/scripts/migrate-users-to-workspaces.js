"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function migrateUsersToWorkspaces() {
    console.log('🔄 Starting user-to-workspace migration...\n');
    try {
        const users = await prisma.user.findMany({
            include: {
                workspace: true,
                role: true,
                tenant: true,
            },
        });
        console.log(`Found ${users.length} users to migrate\n`);
        let migrated = 0;
        let skipped = 0;
        let errors = 0;
        for (const user of users) {
            try {
                if (!user.workspaceId || !user.workspace) {
                    console.log(`⚠️  Skipping user ${user.id} (${user.email}): No workspace assigned`);
                    skipped++;
                    continue;
                }
                const existing = await prisma.userWorkspace.findUnique({
                    where: {
                        userId_workspaceId: {
                            userId: user.id,
                            workspaceId: user.workspaceId,
                        },
                    },
                });
                if (existing) {
                    console.log(`⏭️  User ${user.id} (${user.email}) already has UserWorkspace entry, skipping...`);
                    skipped++;
                    continue;
                }
                const otherWorkspaces = await prisma.userWorkspace.findMany({
                    where: {
                        userId: user.id,
                    },
                });
                const isDefault = otherWorkspaces.length === 0;
                await prisma.userWorkspace.create({
                    data: {
                        tenantId: user.tenantId,
                        userId: user.id,
                        workspaceId: user.workspaceId,
                        roleId: user.roleId,
                        defaultWorkspace: isDefault,
                        status: user.status === 'Active' ? 'Active' : 'Inactive',
                    },
                });
                console.log(`✅ Migrated user ${user.id} (${user.email}) to workspace ${user.workspaceId}${isDefault ? ' (default)' : ''}`);
                migrated++;
            }
            catch (error) {
                console.error(`❌ Error migrating user ${user.id} (${user.email}):`, error.message);
                errors++;
            }
        }
        console.log('\n📊 Migration Summary:');
        console.log(`   ✅ Migrated: ${migrated}`);
        console.log(`   ⏭️  Skipped: ${skipped}`);
        console.log(`   ❌ Errors: ${errors}`);
        console.log(`   📝 Total: ${users.length}`);
        if (errors === 0) {
            console.log('\n🎉 Migration completed successfully!');
        }
        else {
            console.log('\n⚠️  Migration completed with errors. Please review the output above.');
        }
    }
    catch (error) {
        console.error('❌ Fatal error during migration:', error);
        throw error;
    }
    finally {
        await prisma.$disconnect();
    }
}
migrateUsersToWorkspaces()
    .catch((error) => {
    console.error('Migration failed:', error);
    process.exit(1);
});
//# sourceMappingURL=migrate-users-to-workspaces.js.map