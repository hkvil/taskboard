import { useDb } from '../../utils/db';

export default defineEventHandler(async (event) => {
    const query = getQuery(event);
    const prisma = useDb();

    const where: any = {};
    if (query.team_id) {
        where.teamId = parseInt(query.team_id as string);
    }
    if (query.search) {
        where.text = { contains: query.search as string, mode: 'insensitive' };
    }
    if (query.assigneeId) {
        where.assignee = query.assigneeId as string;
    }
    if (query.tagId) {
        where.tags = { some: { id: parseInt(query.tagId as string) } };
    }

    return await prisma.todo.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
            _count: {
                select: { comments: true }
            },
            tags: true
        }
    });
});
