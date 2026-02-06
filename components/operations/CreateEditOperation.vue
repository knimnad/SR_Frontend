<template>
  <v-dialog :model-value="show" max-width="640" @update:model-value="$emit('close')">
    <v-card>
      <v-card-title class="text-h6">{{ model ? 'Edit Operation' : 'Create Operation' }}</v-card-title>
      <v-divider />
      <v-card-text>
        <v-form ref="formRef" v-model="valid">
          <v-row dense>
            <v-col cols="12" md="6">
              <v-text-field v-model="form.code" label="Code (e.g., tp, cp)" :rules="[rRequired]" :disabled="!!model" />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="form.name" label="Name" :rules="[rRequired]" />
            </v-col>
            <v-col cols="12" md="2">
              <v-text-field v-model.number="form.display_order" type="number" label="Display Order" />
            </v-col>
            <v-col cols="12">
              <v-textarea v-model="form.description" label="Description" rows="2" />
            </v-col>
            <v-col cols="12" md="6">
              <v-switch color=success v-model="form.isActive" label="Active?" />
            </v-col>
          </v-row>
        </v-form>
      </v-card-text>
      <v-divider />
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="$emit('close')">Cancel</v-btn>
        <v-btn color="primary" :loading="saving" :disabled="!valid" @click="onSave">
          {{ model ? 'Save' : 'Create' }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
const props = defineProps<{ show: boolean; model: any | null }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'saved'): void }>();

const { $axios } = useNuxtApp();
const loadingStore = useLoadingStore();
const alertStore = useAlertStore();

const formRef = ref();
const valid = ref(false);
const saving = ref(false);

const form = reactive({
  code: '',
  name: '',
  description: '',
  isActive: true,
  display_order: 0,
});

watch(
  () => props.model,
  (m) => {
    if (m) Object.assign(form, { code: m.code, name: m.name, description: m.description || '', isActive: !!m.isActive, display_order: m.display_order ?? 0 });
    else Object.assign(form, { code: '', name: '', description: '', isActive: true, display_order: 0 });
  },
  { immediate: true }
);

const rRequired = (v: any) => (!!v ? true : 'Required');

const onSave = async () => {
  const ok = await formRef.value?.validate();
  if (!ok?.valid) return;

  try {
    saving.value = true;
    loadingStore.start();
    if (props.model) {
      const r = await $axios.put(`/operation/${props.model.id}`, form);
      if (r.status === 200) {
        alertStore.showSuccessAlert('Updated');
        emit('saved');
      } else throw new Error();
    } else {
      const r = await $axios.post(`/operation/`, form);
      if (r.status === 200 || r.status === 201) {
        alertStore.showSuccessAlert('Created');
        emit('saved');
      } else throw new Error();
    }
  } catch (e: any) {
    alertStore.showErrorAlert('Save failed', e?.response?.data?.detail || 'Please try again');
  } finally {
    saving.value = false;
    loadingStore.stop();
  }
};
</script>
