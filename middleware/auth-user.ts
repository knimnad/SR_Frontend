export default defineNuxtRouteMiddleware(() => {
  const { user } = useAuth();
  if (!(user.value?.isAuthenticated && user.value?.userType == "user")) {
    return navigateTo("/auth/login");
  }
});
