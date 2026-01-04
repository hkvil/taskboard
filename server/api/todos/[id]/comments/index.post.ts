import { getServerSession } from "#auth";
import { useDb } from "~/server/utils/db";

export default defineEventHandler(async (event) => {
    const session = await getServerSession(event);
    if (!session?.user?.email) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' });
    }

    const todoId = Number(getRouterParam(event, 'id'));
    const body = await readBody(event);
    const prisma = useDb();

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) throw createError({ statusCode: 401, statusMessage: 'User not found' });

    const comment = await prisma.comment.create({
        data: {
            text: body.text,
            todoId,
            userId: user.id
        },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    image: true
                }
            }
        }
    });

    return comment;
});
