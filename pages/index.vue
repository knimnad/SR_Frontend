<template>
  <div class="pa-4">
    <h2 class="text-h5 mb-4">Dashboard</h2>
    <p>Welcome, {{ user?.userData?.fname }}!</p>
  </div>
</template>
<script setup lang="ts">
const { user } = useAuth()
</script>
