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

    // Check project ownership (admin)
    if (team.project.userId !== currentUser.id) {
        throw createError({ statusCode: 403, statusMessage: 'Only project owner can add team members' })
    }

    // Verify user is in project?
    // User request: "we can also assign or remove to certain team"
    // Usually team members must be project members first.
    // Let's enforce that.
    const projectMember = await prisma.projectMember.findUnique({
        where: {
            projectId_userId: {
                projectId: team.projectId,
                userId
            }
        }
    })

    // Also include the project owner implicitly? 
    // If the user to add is the project owner, they are implicitly a member.
    // But let's stick to the explicit relation for simplicity, OR check if userId is project owner.
    const isProjectOwner = team.project.userId === userId;

    if (!projectMember && !isProjectOwner) {
        throw createError({ statusCode: 400, statusMessage: 'User must be a member of the project first' })
    }

    // Check if already in team
    const existing = await prisma.teamMember.findUnique({
        where: {
            teamId_userId: {
                teamId,
                userId
            }
        }
    })

    if (existing) {
        return existing
    }

    const member = await prisma.teamMember.create({
        data: {
            teamId,
            userId
        }
    })

    return member
})
