import { useDb } from '../../utils/db';

export default defineEventHandler(async (event) => {
    const prisma = useDb();
    return await prisma.tag.findMany({
        orderBy: { name: 'asc' }
    });
});
