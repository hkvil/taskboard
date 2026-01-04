import { useDb } from '../../utils/db';

export default defineEventHandler(async (event) => {
    const body = await readBody(event);
    if (!body.name) {
        throw createError({ statusCode: 400, statusMessage: 'Name is required' });
    }

    const prisma = useDb();

    // Check if tag exists
    const existing = await prisma.tag.findUnique({ where: { name: body.name } });
    if (existing) return existing;

    return await prisma.tag.create({
        data: {
            name: body.name,
            color: body.color || 'blue'
        }
    });
});
