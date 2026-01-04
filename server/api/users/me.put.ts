import { getServerSession } from "#auth";
import { useDb } from "~/server/utils/db";

export default defineEventHandler(async (event) => {
    const session = await getServerSession(event);
    if (!session?.user?.email) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' });
    }

    const body = await readBody(event);
    const prisma = useDb();

    const updatedUser = await prisma.user.update({
        where: { email: session.user.email },
        data: {
            name: body.name,
            image: body.image
        }
    });

    return updatedUser;
});
