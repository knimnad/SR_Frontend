export default defineNuxtRouteMiddleware(async () => {
  const { fetchUser } = useAuth()
  try {
    await fetchUser()
  } catch (e) {
    // Don't block navigation on auth backend failures in dev — log and continue
    // fetchUser already handles common cases, but protect against unexpected errors
    // to keep the dev server responsive when the API is down or returns 401.
    // eslint-disable-next-line no-console
    console.warn('fetchUser middleware error:', e)
  }
})
