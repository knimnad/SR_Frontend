<template>
  <v-dialog :model-value="show" max-width="640" @update:model-value="$emit('close')">
    <v-card>
      <v-card-title class="text-h6">Create Employee</v-card-title>
      <v-divider />
      <v-card-text>
        <v-form ref="formRef" v-model="valid">
          <v-row dense>
            <v-col cols="12" md="6">
              <v-text-field v-model="form.fname" label="First Name" hint="ex: John" :rules="[rRequired]"/>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="form.lname" label="Last Name" hint="ex: Doe" />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="form.nic" label="NIC" hint="ex: 972222224V" :rules="[ nicValidation(form.nic) ]" />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="form.phone" label="Phone" hint="ex: 0771234567" :rules="[phoneNumValidation(form.phone)]"/>
            </v-col>
            <v-col cols="12">
              <v-text-field v-model="form.address" label="Address" hint="ex: 123 Main St" />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="form.hired_on"
                label="Hired On"
                type="date"
                :rules="[rRequired, validateDate(form.hired_on)]"
              />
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
        <v-btn color="primary" :loading="saving" @click="onSave">
          Create
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
const props = defineProps<{ show: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'created'): void }>();

const { $axios } = useNuxtApp();
const loadingStore = useLoadingStore();
const alertStore = useAlertStore();

const formRef = ref();
const valid = ref(false);
const saving = ref(false);

const form = reactive({
  fname: '',
  lname: '',
  nic: '',
  phone: '',
  address: '',
  isActive: true,
  hired_on: new Date().toISOString().slice(0, 10),
});

const rRequired = (v: any) => (!!v ? true : 'Required');

const onSave = async () => {
  const ok = await formRef.value?.validate();
  if (!ok?.valid) return;

  try {
    saving.value = true;
    loadingStore.start();
    const res = await $axios.post('/employee/', form);
    if (res.status === 200 || res.status === 201) {
      alertStore.showSuccessAlert('Employee created', '', 2000);
      emit('created');
    } else {
      throw new Error('Create failed');
    }
  } catch (e: any) {
    alertStore.showErrorAlert('Create failed', e?.response?.data?.detail || 'Please try again');
  } finally {
    saving.value = false;
    loadingStore.stop();
  }
};
</script>
