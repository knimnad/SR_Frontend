import { fa } from "vuetify/locale";

type User = {
  userData: any;
  userType: string;
  roles: any[];
  permissions: any[];
  isAuthenticated: boolean;
  isActive: boolean;
  id: number;
};

export const useAuth = () => {
  const user = useState<User | null>("user", () => null);
  const token = useCookie("access_token");
  const router = useRouter();
  const config = useRuntimeConfig();

  const mergePermissions = (pdata: any[]) => {
    const mergedPermissions: any[] = [];

    pdata.forEach((permission) => {
      const existing = mergedPermissions.find(
        (p) => p.name_id === permission.name_id
      );

      if (existing) {
        // Merge with OR
        existing.create ||= permission.create;
        existing.read ||= permission.read;
        existing.update ||= permission.update;
        existing.delete ||= permission.delete;
      } else {
        // Add new
        const { id, ...rest } = permission;
        mergedPermissions.push(rest);
      }
    });

    return mergedPermissions;
  };

  const fetchUser = async (attemptRefresh: boolean = true) => {
    try {
      user.value = null;

      const res = await $fetch<User>(`${config.public.apiBase}/auth/me`, {
        credentials: "include",
        headers: {
          Authorization: `Bearer ${token.value}`,
        },
      });

      user.value = {
        userData: res.userData,
        userType: res.userType,
        roles: res.roles,
        permissions: mergePermissions(res.permissions),
        isAuthenticated: true,
        isActive: res.isActive,
        id: Number(res.id),
      };
    } catch (e: any) {
      // If it's a 401 and we haven't tried refreshing yet, attempt refresh
      if (e?.response?.status === 401 && attemptRefresh) {
        try {
          const refreshSuccess = await refreshToken();
          if (refreshSuccess) {
            // Retry fetchUser without attempting another refresh
            return await fetchUser(false);
          }
        } catch (refreshError) {
          // Refresh failed
        }
      }

      user.value = null;
    }
  };

  const login = async (data: any, rememberMe: boolean = false) => {
    const loginData = {
      email: data.email,
      password: data.password,
      remember_me: rememberMe,
    };

    const res = await $fetch<{
      access_token: string;
      token_type: string;
      expires_in: number;
      expires_at: string;
      remember_me: boolean;
    }>(`${config.public.apiBase}/auth/login`, {
      method: "POST",
      body: loginData,
      credentials: "include",
    });

    // Store token in cookie (backend also sets httpOnly cookie)
    token.value = res.access_token;

    await fetchUser();
  };

  const refreshToken = async () => {
    try {
      const res = await $fetch<{
        access_token: string;
        token_type: string;
        expires_in: number;
        expires_at: string;
        remember_me: boolean;
      }>(`${config.public.apiBase}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });

      token.value = res.access_token;
      await fetchUser();
      return true;
    } catch (error) {
      console.error("Token refresh failed:", error);
      return false;
    }
  };

  const logout = async () => {
    try {
      await $fetch(`${config.public.apiBase}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Logout API call failed:", error);
    }

    // Clear local state
    token.value = null;
    user.value = null;
    return navigateTo("/auth/login");
  };

  const hasPermission = (
    permission_id: string = "",
    action: Array<string> = []
  ) => {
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
      permission_result = true;
      action.forEach((act) => {
        permission_result = permission_result && result[act];
      });
    }

    return permission_result;
  };

  return { user, login, logout, fetchUser, hasPermission, refreshToken };
};
