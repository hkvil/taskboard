import { useDb } from '../../utils/db';

export default defineEventHandler(async (event) => {
    const body = await readBody(event);

    if (!body.text) {
        throw createError({ statusCode: 400, statusMessage: 'Text is required' });
    }

    const prisma = useDb();
    return await prisma.todo.create({
        data: {
            text: body.text,
            assignee: body.assignee,
            priority: body.priority || 'medium',
            status: 'todo',
            tags: body.tags && body.tags.length > 0 ? {
                connect: body.tags.map((id: number) => ({ id }))
            } : undefined,
            dueDate: body.dueDate ? new Date(body.dueDate) : null,
            teamId: body.team_id ? parseInt(body.team_id) : null
        }
    });
});
