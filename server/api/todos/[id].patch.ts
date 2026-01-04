import { useDb } from '../../utils/db';

export default defineEventHandler(async (event) => {
    const id = getRouterParam(event, 'id');
    const body = await readBody(event);

    if (!id) {
        throw createError({ statusCode: 400, statusMessage: 'ID is required' });
    }

    const prisma = useDb();
    return await prisma.todo.update({
        where: { id: parseInt(id) },
        data: {
            ...body,
            tags: body.tags ? {
                set: body.tags.map((id: number) => ({ id }))
            } : undefined
        }
    });
});
