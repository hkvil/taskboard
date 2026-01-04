import { getServerSession } from "#auth";
import { useDb } from "~/server/utils/db";

export default defineEventHandler(async (event) => {
    const session = await getServerSession(event);
    if (!session?.user?.email) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' });
    }

    const commentId = Number(getRouterParam(event, 'commentId'));
    const prisma = useDb();

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) throw createError({ statusCode: 401, statusMessage: 'User not found' });

    // Check ownership
    const comment = await prisma.comment.findUnique({ where: { id: commentId } });
    if (!comment) throw createError({ statusCode: 404, statusMessage: 'Comment not found' });

    if (comment.userId !== user.id) {
        throw createError({ statusCode: 403, statusMessage: 'Forbidden' });
    }

    await prisma.comment.delete({
        where: { id: commentId }
    });

    return { success: true };
});
