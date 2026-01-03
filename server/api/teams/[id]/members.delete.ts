import { useDb } from '../../../utils/db'
import { getServerSession } from '#auth'

export default defineEventHandler(async (event) => {
    const session = await getServerSession(event)
    if (!session?.user?.email) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }

    const body = await readBody(event)
    const { userId } = body
    if (!userId) throw createError({ statusCode: 400, statusMessage: 'User ID required' })

    const teamId = parseInt(event.context.params!.id)
    if (isNaN(teamId)) throw createError({ statusCode: 400, statusMessage: 'Invalid ID' })

    const prisma = useDb()

    const currentUser = await prisma.user.findUnique({
        where: { email: session.user.email }
    })

    if (!currentUser) throw createError({ statusCode: 401, statusMessage: 'User not found' })

    const team = await prisma.team.findUnique({
        where: { id: teamId },
        include: { project: true }
    })

    if (!team) throw createError({ statusCode: 404, statusMessage: 'Team not found' })

    if (team.project.userId !== currentUser.id) {
        throw createError({ statusCode: 403, statusMessage: 'Only project owner can remove team members' })
    }

    const deleted = await prisma.teamMember.deleteMany({
        where: {
            teamId,
            userId
        }
    })

    return { success: true, count: deleted.count }
})
