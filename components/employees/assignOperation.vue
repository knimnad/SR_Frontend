<template>
  <v-dialog :model-value="show" max-width="720" @update:model-value="$emit('close')">
    <v-card>
      <v-card-title class="text-h6">
        Assign operation(s) — {{ employee?.fname }} {{ employee?.lname || '' }}
      </v-card-title>
      <v-divider />
      <v-card-text>
        <v-row>
          <v-col cols="12">
            <v-select
              v-model="selectedOps"
              :items="operationItems"
              item-title="name"
              item-value="id"
              label="Operations"
              multiple
              chips
              :loading="loadingOps"
            />
          </v-col>
        </v-row>
        <small class="text-medium-emphasis">
          Tip: select one or more operations. Removing a previously assigned operation will unassign it.
        </small>
      </v-card-text>
      <v-divider />
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="$emit('close')">Cancel</v-btn>
        <v-btn color="primary" :loading="saving" @click="save">Save</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
const props = defineProps<{ show: boolean; employee: any | null }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'saved'): void }>();

const { $axios } = useNuxtApp();
const loadingStore = useLoadingStore();
const alertStore = useAlertStore();

const operationItems = ref<any[]>([]);
const selectedOps = ref<number[]>([]);
const originalOps = ref<number[]>([]);
const loadingOps = ref(false);
const saving = ref(false);


onMounted(() => fetchOperations());

const fetchOperations = async () => {
  try {
    const opsRes = await $axios.get('/operation/all?skip=0&limit=1000');
    operationItems.value = Array.isArray(opsRes.data) ? opsRes.data : [];
    const assignedRes = await $axios.get(`/employee/${props.employee.id}/operations`);
    const ids = Array.isArray(assignedRes.data)
      ? assignedRes.data.map((x: any) => x.operation_id)
      : [];
    selectedOps.value = [...ids];
    originalOps.value = [...ids];
  } catch (e) {
    alertStore.showErrorAlert('Failed to load operations');
  }
};

const save = async () => {
  if (!props.employee?.id) return;
  try {
    saving.value = true;
    loadingStore.start();

    // Compute removals (in original but not in selected)
    const toRemove = originalOps.value.filter((id) => !selectedOps.value.includes(id));
    // Compute additions (in selected but not in original)
    const toAdd = selectedOps.value.filter((id) => !originalOps.value.includes(id));

    // 1) Assign additions (bulk)
    if (toAdd.length) {
      await $axios.post(`/employee/${props.employee.id}/operations`, {
        operation_ids: toAdd,
      });
    }

    // 2) Remove deletions (one by one)
    for (const opId of toRemove) {
      await $axios.delete(`/employee/${props.employee.id}/operations/${opId}`);
    }

    alertStore.showSuccessAlert('Operations updated');
    emit('saved');
  } catch (e: any) {
    const msg = e?.response?.data?.detail || 'Please try again';
    alertStore.showErrorAlert('Update failed', msg);
  } finally {
    saving.value = false;
    loadingStore.stop();
  }
};
</script>
