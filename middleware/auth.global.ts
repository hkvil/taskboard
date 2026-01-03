export default defineNuxtRouteMiddleware((to) => {
    const { status } = useAuth()

    // Allow access to login page
    if (to.path === '/login') {
        return
    }

    // If unauthenticated, redirect to login
    if (status.value === 'unauthenticated') {
        return navigateTo('/login')
    }
})
