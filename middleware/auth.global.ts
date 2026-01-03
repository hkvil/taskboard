export default defineNuxtRouteMiddleware((to) => {
    const { status } = useAuth()

    // Redirect to home if already logged in
    if (to.path === '/login' && status.value === 'authenticated') {
        return navigateTo('/')
    }

    // Allow access to login page
    if (to.path === '/login') {
        return
    }

    // If unauthenticated, redirect to login
    if (status.value === 'unauthenticated') {
        return navigateTo('/login')
    }
})
