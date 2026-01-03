import { useDb } from '../../utils/db'
import { getServerSession } from '#auth'

export default defineEventHandler(async (event) => {
    const session = await getServerSession(event)

    if (!session || !session.user || !session.user.id) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }

    const userId = session.user.id
    console.log('Project Create - UserID:', userId)

    const body = await readBody(event)
    console.log('Project Create - Body:', body)

    if (!body.name) {
        throw createError({ statusCode: 400, statusMessage: 'Name is required' })
    }

    const prisma = useDb()
    return await prisma.project.create({
        data: {
            name: body.name,
            color: body.color || '#6366f1',
            userId: userId
        }
    })
})
