<template>
  <v-container fluid class="fill-height d-flex justify-center align-center">
    <v-card class="pa-6 text-center" elevation="8" max-width="450">
      <v-icon size="64" color="error" class="mb-4"> mdi-lock-alert </v-icon>

      <h2 class="mb-2">Access Denied</h2>
      <p class="text-medium-emphasis mb-6">
        You don’t have permission to open this page. Please contact your
        administrator if you think this is a mistake.
      </p>

      <v-btn color="primary"  prepend-icon="mdi-undo" variant="flat" @click="goHome"> Back </v-btn>
    </v-card>
  </v-container>
</template>

<script setup>
import { useRouter } from "vue-router";

const router = useRouter();

const goHome = () => {
  router.back();
};
</script>

<style scoped>
.fill-height {
  min-height: 100vh;
  background: linear-gradient(135deg, #f44336, #e57373);
}
</style>
