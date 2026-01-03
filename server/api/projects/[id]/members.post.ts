import { useDb } from '../../../utils/db'
import { getServerSession } from '#auth'

export default defineEventHandler(async (event) => {
    const session = await getServerSession(event)
    // Assumption: we need a way to identify the current user ID reliably. 
    // The default NextAuth session might not have the ID if not customized.
    // However, usually we can get it from email or explicit callback.
    // Let's assume we can look up the user by email if ID is missing in session.

    if (!session?.user?.email) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }

    const body = await readBody(event)
    const { userId } = body
    if (!userId) throw createError({ statusCode: 400, statusMessage: 'User ID required' })

    const projectId = parseInt(event.context.params!.id)
    if (isNaN(projectId)) throw createError({ statusCode: 400, statusMessage: 'Invalid ID' })

    const prisma = useDb()

    // Get current user to check ownership
    const currentUser = await prisma.user.findUnique({
        where: { email: session.user.email }
    })

    if (!currentUser) throw createError({ statusCode: 401, statusMessage: 'User not found' })

    const project = await prisma.project.findUnique({
        where: { id: projectId }
    })

    if (!project) throw createError({ statusCode: 404, statusMessage: 'Project not found' })

    // Only Owner can add members? Or existing members?
    // User request: "lets assume the one creating project is the admin for that project"
    // So only owner (creator) can invite.
    if (project.userId !== currentUser.id) {
        throw createError({ statusCode: 403, statusMessage: 'Only project owner can add members' })
    }

    // Check if user exists
    const userToAdd = await prisma.user.findUnique({ where: { id: userId } })
    if (!userToAdd) throw createError({ statusCode: 404, statusMessage: 'User to add not found' })

    // Check if already member
    const existing = await prisma.projectMember.findUnique({
        where: {
            projectId_userId: {
                projectId,
                userId
            }
        }
    })

    if (existing) {
        return existing
    }

    const member = await prisma.projectMember.create({
        data: {
            projectId,
            userId,
            role: 'member'
        }
    })

    return member
})
