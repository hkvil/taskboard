import { useDb } from '../../utils/db';
import { getServerSession } from '#auth';

export default defineEventHandler(async (event) => {
    const session = await getServerSession(event);
    if (!session?.user?.email) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' });
    }

    const id = getRouterParam(event, 'id');
    if (!id) {
        throw createError({ statusCode: 400, statusMessage: 'ID is required' });
    }

    const projectId = parseInt(id);
    const prisma = useDb();

    // Check ownership
    const project = await prisma.project.findUnique({
        where: { id: projectId }
    });

    if (!project) throw createError({ statusCode: 404, statusMessage: 'Project not found' });

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) throw createError({ statusCode: 401, statusMessage: 'User not found' });

    if (project.userId !== user.id) {
        throw createError({ statusCode: 403, statusMessage: 'Only the project creator can delete this project' });
    }

    await prisma.project.delete({
        where: { id: projectId }
    });

    return { success: true };
});
