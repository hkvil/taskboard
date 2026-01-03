import { useDb } from '../../utils/db'
import { getServerSession } from '#auth'

export default defineEventHandler(async (event) => {
    const session = await getServerSession(event)

    if (!session || !session.user || !session.user.id) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }

    const prisma = useDb()
    return await prisma.project.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: 'desc' }
    })
})
