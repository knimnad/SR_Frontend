<template>
  <v-container class="fill-height d-flex" fluid>
    <v-row justify="center" align="center" class="mt-10 fill-height">
      <v-col cols="12" sm="8" md="4">
        <v-card class="pa-6">
            <v-card-title class="text-h5 mb-4 text-center d-flex flex-row align-center justify-center ga-3">
                <v-img src="/images/logo.webp" alt="Uruwala Estate Logo" class="login-logo"></v-img>
                <h3 class="mb-0 logo-title">Uruwala Estate</h3>
            </v-card-title>

          <v-card-text>
            <v-form ref="form" @submit.prevent="handleLogin">
              <v-text-field class="email-field" label="Email" v-model="email" type="email" name="email" autocomplete="username"
                required prepend-inner-icon="mdi-email" :rules="[rules.required, rules.email]" />
              <v-text-field class="password-field" label="Password" v-model="password" :type="showPassword ? 'text' : 'password'" name="password"
                autocomplete="current-password" required prepend-inner-icon="mdi-lock" :append-inner-icon="showPassword ? 'mdi-eye-off' : 'mdi-eye'" :rules="[rules.required]" 
                @click:append-inner="showPassword = !showPassword"
              />

              <v-checkbox v-model="rememberMe" label="Remember me" color="primary" hide-details class="mb-2" />

              <v-btn type="submit" block color="primary" class="my-4">
                Login
              </v-btn>

              <v-divider class="my-4" />

              <!-- <v-btn
                block
                variant="outlined"
                color="secondary"
                @click="goToCreateAccount"
              >
                Create Account
              </v-btn> -->
            </v-form>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { ref } from "vue";
const { login, user } = useAuth();
const router = useRouter();
const alertStore = useAlertStore();
const loadingStore = useLoadingStore();

const email = ref(null);
const password = ref(null);
const showPassword = ref(false);
const rememberMe = ref(true);
const error = ref("");
const valid = ref(false);
const form = ref();

const rules = {
  required: (value) => !!value || "Required.",
  email: (value) => /.+@.+\..+/.test(value) || "E-mail must be valid",
};

const handleLogin = async () => {
  const { valid } = await form.value.validate();
  if (valid) {
    try {
      loadingStore.start();
      await login({ email: email.value, password: password.value }, rememberMe.value);
      loadingStore.stop();

      if (user.value?.isAuthenticated && user.value.userType == "user") {
        router.push("/");
      } else if (
        user.value?.isAuthenticated &&
        user.value.userType == "admin" &&
        user.value.isActive == 1
      ) {
        router.push("/voffice");
      } else {
        router.push("/auth/login");
        alertStore.showErrorAlert(
          "Login Failed",
          "Please check your email and password"
        );
      }
    } catch (error) {
      loadingStore.stop();
      alertStore.showErrorAlert(
        "Login Failed",
        "Please check your email and password"
      );
    }
  }
};

// const goToCreateAccount = () => {
//   router.push("/auth/register");
// };
</script>

<style scoped>
.password-field :deep(.v-field__append-inner) {
  padding-left: 8px;
}

.password-field :deep(.v-field__prepend-inner) {
  padding-right: 8px;
}

.email-field :deep(.v-field__prepend-inner) {
  padding-right: 8px;
}

.login-logo {
  width: 40px;
  max-width: 40px;
  height: auto;
}

.logo-title {
  font-family: Inter, ui-sans-serif, system-ui;
}
</style>
