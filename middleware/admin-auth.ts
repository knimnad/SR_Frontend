export default defineNuxtRouteMiddleware((to, from) => {
  const { user } = useAuth();
  const requiredPermissions: any[] = Array.isArray(to.meta.requiredPermissions) ? to.meta.requiredPermissions : [];

  const hasPermission = (permission_id: string = "") => {
    if (!user.value) return false;

    // if supper admin, all permissions have
    if (
      user.value.roles.some(
        (role) => role.name.toLowerCase() == "Supper Admin".toLowerCase()
      )
    ) {
      return true;
    }

    //if not, need to check permissions
    const result = user.value.permissions.find(
      (permission) =>
        permission.name_id.toLowerCase() == permission_id.toLowerCase()
    );

    let permission_result = false;

    if (result) {
      permission_result = result["read"];
    }

    return permission_result;
  };

  if (
    !(
      user.value?.isAuthenticated &&
      user.value?.userType == "admin" &&
      user.value?.isActive
    )
  ) {
    return navigateTo("/auth/login");
  }

  let permissions_status = false;

  requiredPermissions.forEach(per => {
    permissions_status = permissions_status || hasPermission(per);
  });

  if(!permissions_status){
    return navigateTo("/auth/access-denied");
  }
});
