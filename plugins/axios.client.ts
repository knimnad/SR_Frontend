import axios from "axios";

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig();
  const token = useCookie("access_token");

  const axiosInstance = axios.create({
    baseURL: `${config.public.apiBase}`,
    withCredentials: true,
  });

  // Request interceptor to add token
  axiosInstance.interceptors.request.use((request) => {
    const token = useCookie("access_token").value;
    if (token) {
      request.headers.Authorization = `Bearer ${token}`;
    }
    return request;
  });

  // Response interceptor to handle token refresh
  axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;

      if (error.response?.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true;

        try {
          // Try to refresh the token
          const { refreshToken } = useAuth();
          const refreshSuccess = await refreshToken();

          if (refreshSuccess) {
            // Retry the original request with the new token
            const newToken = useCookie("access_token").value;
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return axiosInstance(originalRequest);
          } else {
            // Refresh failed, redirect to login
            await navigateTo("/auth/login");
          }
        } catch (refreshError) {
          // Refresh failed, redirect to login
          await navigateTo("/auth/login");
        }
      }

      return Promise.reject(error);
    }
  );

  return {
    provide: {
      axios: axiosInstance,
    },
  };
});
