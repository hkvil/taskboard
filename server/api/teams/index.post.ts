import { useDb } from '../../utils/db';

export default defineEventHandler(async (event) => {
    const body = await readBody(event);

    if (!body.name || !body.project_id) {
        throw createError({ statusCode: 400, statusMessage: 'Name and project_id are required' });
    }

    const prisma = useDb();
    return await prisma.team.create({
        data: {
            name: body.name,
            projectId: parseInt(body.project_id),
            color: body.color || '#8b5cf6'
        }
    });
});
