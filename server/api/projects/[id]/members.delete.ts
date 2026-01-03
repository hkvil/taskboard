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

    const projectId = parseInt(event.context.params!.id)
    if (isNaN(projectId)) throw createError({ statusCode: 400, statusMessage: 'Invalid ID' })

    const prisma = useDb()

    const currentUser = await prisma.user.findUnique({
        where: { email: session.user.email }
    })

    if (!currentUser) throw createError({ statusCode: 401, statusMessage: 'User not found' })

    const project = await prisma.project.findUnique({
        where: { id: projectId }
    })

    if (!project) throw createError({ statusCode: 404, statusMessage: 'Project not found' })

    if (project.userId !== currentUser.id) {
        throw createError({ statusCode: 403, statusMessage: 'Only project owner can remove members' })
    }

    // Cannot remove owner?
    if (userId === project.userId) {
        throw createError({ statusCode: 400, statusMessage: 'Cannot remove project owner' })
    }

    const deleted = await prisma.projectMember.deleteMany({
        where: {
            projectId,
            userId
        }
    })

    return { success: true, count: deleted.count }
})
