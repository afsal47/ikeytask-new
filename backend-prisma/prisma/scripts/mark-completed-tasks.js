"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function markCompletedTasks() {
    console.log('🔄 Marking completed tasks with time grades...');
    const completedTasks = await prisma.task.findMany({
        where: {
            status: 'Done',
            OR: [
                { timeGrade: null },
                { timeGrade: '' },
            ],
        },
    });
    console.log(`Found ${completedTasks.length} completed tasks to mark`);
    let marked = 0;
    let skipped = 0;
    for (const task of completedTasks) {
        let timeGrade = null;
        if (task.estimatedHours && task.actualHours) {
            const efficiency = (task.estimatedHours / task.actualHours) * 100;
            if (efficiency >= 90) {
                timeGrade = 'Excellent';
            }
            else if (efficiency >= 70) {
                timeGrade = 'Good';
            }
            else if (efficiency >= 50) {
                timeGrade = 'Fair';
            }
            else {
                timeGrade = 'Poor';
            }
        }
        else {
            timeGrade = 'No Estimate';
        }
        try {
            await prisma.task.update({
                where: { id: task.id },
                data: { timeGrade },
            });
            marked++;
        }
        catch (error) {
            console.error(`Failed to mark task ${task.id}:`, error);
            skipped++;
        }
    }
    console.log(`✅ Marked ${marked} tasks`);
    if (skipped > 0) {
        console.log(`⚠️  Skipped ${skipped} tasks due to errors`);
    }
    console.log('✅ Done!');
}
markCompletedTasks()
    .catch((error) => {
    console.error('Error marking tasks:', error);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=mark-completed-tasks.js.map