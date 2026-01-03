import { useDb } from '../../utils/db';

export default defineEventHandler(async (event) => {
    const query = getQuery(event);
    const prisma = useDb();

    const where: any = {};
    if (query.project_id) {
        where.projectId = parseInt(query.project_id as string);
    }

    return await prisma.team.findMany({
        where,
        orderBy: { createdAt: 'desc' }
    });
});
