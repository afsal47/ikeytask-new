"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function migrateProjectMembers() {
    console.log('🔄 Starting project members migration...');
    try {
        const tenants = await prisma.tenant.findMany();
        console.log(`Found ${tenants.length} tenants`);
        for (const tenant of tenants) {
            console.log(`\n📋 Processing tenant: ${tenant.tenantName} (${tenant.tenantCode})`);
            const teamLeadRole = await prisma.projectRole.upsert({
                where: {
                    tenantId_name: {
                        tenantId: tenant.id,
                        name: 'Team Lead',
                    },
                },
                update: {},
                create: {
                    tenantId: tenant.id,
                    name: 'Team Lead',
                    description: 'Team Lead responsible for managing the project team',
                    status: 'Active',
                    displayOrder: 1,
                },
            });
            console.log(`✅ Created/found ProjectRole: Team Lead (ID: ${teamLeadRole.id})`);
            const developerRole = await prisma.projectRole.upsert({
                where: {
                    tenantId_name: {
                        tenantId: tenant.id,
                        name: 'Developer',
                    },
                },
                update: {},
                create: {
                    tenantId: tenant.id,
                    name: 'Developer',
                    description: 'Developer working on the project',
                    status: 'Active',
                    displayOrder: 2,
                },
            });
            console.log(`✅ Created/found ProjectRole: Developer (ID: ${developerRole.id})`);
            const teamLeads = await prisma.$queryRaw `
        SELECT * FROM project_team_leads WHERE "tenantId" = ${tenant.id}
      `;
            console.log(`📝 Found ${teamLeads.length} team lead assignments`);
            for (const teamLead of teamLeads) {
                const existing = await prisma.projectMember.findFirst({
                    where: {
                        projectId: teamLead.projectId,
                        userId: teamLead.teamLeadId,
                        projectRoleId: teamLeadRole.id,
                    },
                });
                if (!existing) {
                    await prisma.projectMember.create({
                        data: {
                            tenantId: teamLead.tenantId,
                            workspaceId: teamLead.workspaceId,
                            projectId: teamLead.projectId,
                            userId: teamLead.teamLeadId,
                            projectRoleId: teamLeadRole.id,
                            assignedDate: teamLead.assignedDate,
                            status: teamLead.status,
                        },
                    });
                    console.log(`  ✅ Migrated team lead: Project ${teamLead.projectId} -> User ${teamLead.teamLeadId}`);
                }
                else {
                    console.log(`  ⏭️  Skipped (already exists): Project ${teamLead.projectId} -> User ${teamLead.teamLeadId}`);
                }
            }
            const developers = await prisma.$queryRaw `
        SELECT * FROM project_developers WHERE "tenantId" = ${tenant.id}
      `;
            console.log(`📝 Found ${developers.length} developer assignments`);
            for (const developer of developers) {
                const existing = await prisma.projectMember.findFirst({
                    where: {
                        projectId: developer.projectId,
                        userId: developer.developerId,
                        projectRoleId: developerRole.id,
                    },
                });
                if (!existing) {
                    await prisma.projectMember.create({
                        data: {
                            tenantId: developer.tenantId,
                            workspaceId: developer.workspaceId,
                            projectId: developer.projectId,
                            userId: developer.developerId,
                            projectRoleId: developerRole.id,
                            assignedDate: developer.assignedDate,
                            status: developer.status,
                        },
                    });
                    console.log(`  ✅ Migrated developer: Project ${developer.projectId} -> User ${developer.developerId}`);
                }
                else {
                    console.log(`  ⏭️  Skipped (already exists): Project ${developer.projectId} -> User ${developer.developerId}`);
                }
            }
        }
        console.log('\n🎉 Migration completed successfully!');
        console.log('\n⚠️  Next steps:');
        console.log('   1. Verify the migrated data in project_members table');
        console.log('   2. Test the application with new structure');
        console.log('   3. Once verified, you can drop the old tables:');
        console.log('      - DROP TABLE project_team_leads;');
        console.log('      - DROP TABLE project_developers;');
    }
    catch (error) {
        console.error('❌ Migration failed:', error);
        throw error;
    }
    finally {
        await prisma.$disconnect();
    }
}
migrateProjectMembers();
//# sourceMappingURL=migrate-project-members.js.map