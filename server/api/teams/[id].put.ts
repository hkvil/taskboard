import { useDb } from '../../utils/db'
import { getServerSession } from '#auth'

export default defineEventHandler(async (event) => {
    const session = await getServerSession(event)
    if (!session?.user?.email) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }

    const id = getRouterParam(event, 'id')
    if (!id) throw createError({ statusCode: 400, statusMessage: 'ID required' })

    const body = await readBody(event)
    const { name, color } = body

    const teamId = parseInt(id)
    const prisma = useDb()

    const user = await prisma.user.findUnique({ where: { email: session.user.email } })
    if (!user) throw createError({ statusCode: 401, statusMessage: 'User not found' })

    const team = await prisma.team.findUnique({
        where: { id: teamId },
        include: { project: true }
    })

    if (!team) throw createError({ statusCode: 404, statusMessage: 'Team not found' })

    if (team.project.userId !== user.id) {
        throw createError({ statusCode: 403, statusMessage: 'Only the project creator can edit teams in this project' })
    }

    const updated = await prisma.team.update({
        where: { id: teamId },
        data: {
            name: name || undefined,
            color: color || undefined
        }
    })

    return updated
})
