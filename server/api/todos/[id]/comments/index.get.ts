import { useDb } from "~/server/utils/db";

export default defineEventHandler(async (event) => {
    const todoId = Number(getRouterParam(event, 'id'));
    const prisma = useDb();

    const comments = await prisma.comment.findMany({
        where: { todoId },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    image: true
                }
            }
        },
        orderBy: { createdAt: 'desc' }
    });

    return comments;
});
