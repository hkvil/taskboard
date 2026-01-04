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

    const teamId = parseInt(id);
    const prisma = useDb();

    const team = await prisma.team.findUnique({
        where: { id: teamId },
        include: { project: true }
    });

    if (!team) throw createError({ statusCode: 404, statusMessage: 'Team not found' });

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) throw createError({ statusCode: 401, statusMessage: 'User not found' });

    // Check if user is the owner of the PROJECT that the team belongs to
    if (team.project.userId !== user.id) {
        throw createError({ statusCode: 403, statusMessage: 'Only the project creator can delete teams in this project' });
    }

    await prisma.team.delete({
        where: { id: teamId }
    });

    return { success: true };
});
