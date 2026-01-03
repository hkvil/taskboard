import { useDb } from '../../utils/db'
import { getServerSession } from '#auth'

export default defineEventHandler(async (event) => {
    const session = await getServerSession(event)

    if (!session || !session.user) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }

    const prisma = useDb()
    const users = await prisma.user.findMany({
        select: {
            id: true,
            name: true,
            email: true,
            image: true
        }
    })

    return users
})
