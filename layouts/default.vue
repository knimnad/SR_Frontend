<template>
  <v-app>
    <v-snackbar
      v-model="showAlert"
      location="top right"
      :timeout="4000"
      :color="alertStore.type"
      elevation="8"
      multi-line
    >
      <div>
        <strong>{{ alertStore.title }}</strong><br />
        {{ alertStore.message }}
      </div>
    </v-snackbar>

    <v-overlay :model-value="loadingStore.loading" persistent class="align-center justify-center">
      <v-progress-circular size="64" indeterminate />
    </v-overlay>

    <v-container v-if="isDrawer" class="py-0 px-0" fluid>
      <NuxtPage />
    </v-container>
    <AppNavBar v-else />
  </v-app>
</template>

<script setup lang="ts">
import AppNavBar from '~/components/servicesTab/AppNavBar.vue'
import { useLoadingStore } from '~/stores/loading'
import { useAlertStore } from '~/stores/alert'
const loadingStore = useLoadingStore()
const alertStore = useAlertStore()
const route = useRoute()

const drawerNotShow = ['/auth', '/register', '/access-denied']
const isDrawer = computed(() => drawerNotShow.some(prefix => route.path.startsWith(prefix)))

const showAlert = computed({
  get: () => !!alertStore.alert,
  set: () => {}
})
</script>
