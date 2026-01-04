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

    const projectId = parseInt(id)
    const prisma = useDb()

    const user = await prisma.user.findUnique({ where: { email: session.user.email } })
    if (!user) throw createError({ statusCode: 401, statusMessage: 'User not found' })

    const project = await prisma.project.findUnique({
        where: { id: projectId }
    })

    if (!project) throw createError({ statusCode: 404, statusMessage: 'Project not found' })

    if (project.userId !== user.id) {
        throw createError({ statusCode: 403, statusMessage: 'Only the project creator can edit this project' })
    }

    const updated = await prisma.project.update({
        where: { id: projectId },
        data: {
            name: name || undefined, // Only update if provided
            color: color || undefined
        }
    })

    return updated
})
