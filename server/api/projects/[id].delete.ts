import { useDb } from '../../utils/db';

export default defineEventHandler(async (event) => {
    const id = getRouterParam(event, 'id');

    if (!id) {
        throw createError({ statusCode: 400, statusMessage: 'ID is required' });
    }

    const prisma = useDb();
    await prisma.project.delete({
        where: { id: parseInt(id) }
    });

    return { success: true };
});
