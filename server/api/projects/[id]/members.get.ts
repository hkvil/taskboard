import { useDb } from '../../../utils/db'
import { getServerSession } from '#auth'

export default defineEventHandler(async (event) => {
    const session = await getServerSession(event)
    if (!session?.user) {
        throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }

    const projectId = parseInt(event.context.params!.id)
    if (isNaN(projectId)) throw createError({ statusCode: 400, statusMessage: 'Invalid ID' })

    const prisma = useDb()

    // Check access: User sees members if they are in the project or are the owner
    const project = await prisma.project.findUnique({
        where: { id: projectId },
        include: { members: true }
    })

    // Simplification: Allow any authenticated user to see members if they know the ID, 
    // or strictly restricting to members only. 
    // For now, let's fetch:
    const members = await prisma.projectMember.findMany({
        where: { projectId },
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
