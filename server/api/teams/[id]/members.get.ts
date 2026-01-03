import { useDb } from '../../../utils/db'
import { getServerSession } from '#auth'

export default defineEventHandler(async (event) => {
    const session = await getServerSession(event)
    if (!session?.user) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }

    const teamId = parseInt(event.context.params!.id)
    if (isNaN(teamId)) throw createError({ statusCode: 400, statusMessage: 'Invalid ID' })

    const prisma = useDb()

    // Check if team exists
    const team = await prisma.team.findUnique({
        where: { id: teamId },
        include: { project: true }
    })

    if (!team) throw createError({ statusCode: 404, statusMessage: 'Team not found' })

    // Fetch members
    const members = await prisma.teamMember.findMany({
        where: { teamId },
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
    })

    return members
})
