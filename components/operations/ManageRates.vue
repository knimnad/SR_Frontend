<template>
  <v-dialog :model-value="show" max-width="900" @update:model-value="$emit('close')">
    <v-card>
      <v-card-title class="text-h6">Rates — {{ operation?.name }} ({{ operation?.code }})</v-card-title>
      <v-divider />
      <v-card-text>
        <v-row class="mb-4" align="end">
          <v-col cols="12" md="3">
            <v-select v-model="form.rate_unit" :items="units" label="Unit" :rules="[rRequired]" />
          </v-col>
          <v-col cols="12" md="3">
            <v-text-field v-model.number="form.rate_amount" type="number" step="0.01" label="Amount" :rules="[rRequired]" />
          </v-col>
          <v-col cols="12" md="3">
            <v-text-field v-model="form.effective_from" type="date" label="Effective From" :rules="[rRequired]" />
          </v-col>
          <v-col cols="12" md="3">
            <v-text-field v-model="form.effective_to" type="date" label="Effective To (optional)" />
          </v-col>
          
          <!-- edit/ cancle actions -->
          <v-col cols="12" class="text-right">
            <v-btn
              v-if="editingId"
              variant="text"
              class="mr-2"
              @click="cancelEdit"
            >
              cancel edit
            </v-btn>
            <v-btn color="primary" :loading="saving" @click="saveRate" :disabled="!canCreate">
              {{ editingId ? 'Save Changes' : 'Add / Update' }}
            </v-btn>
          </v-col>

        </v-row>

        <v-data-table
          :headers="headers"
          :items="rates"
          item-key="id"
          density="comfortable"
        >
          <template #item.amount="{ item }">{{ Number(item.amount).toFixed(4) }}</template>
          <template #item.actions="{ item }">
            <v-btn size="small" class="mr-2" color="indigo" @click="editRate(item)">edit</v-btn>
            <v-btn size="small" color="error" @click="remove(item.id)">delete</v-btn>
          </template>
        </v-data-table>
      </v-card-text>
      <v-divider />
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="$emit('close')">Close</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
const props = defineProps<{ show: boolean; operation: any | null }>();
const emit = defineEmits<{ (e: 'close'): void }>();

const { $axios } = useNuxtApp();
const alertStore = useAlertStore();
const loadingStore = useLoadingStore();

const rates = ref<any[]>([]);
const headers = [
  { title: 'Unit', key: 'rate_unit' as const},
  { title: 'Amount', key: 'amount' as const},
  { title: 'Effective From', key: 'effective_from' as const},
  { title: 'Effective To', key: 'effective_to' as const},
  { title: 'Actions', key: 'actions' as const, align: 'end' as const },
] as const;
const units = ['kg', 'gram', 'day', 'hour', 'month', 'piece'];

const form = reactive({
  rate_unit: 'day',
  rate_amount: null as any,
  effective_from: new Date().toISOString().slice(0, 10),
  effective_to: '' as string | null,
});

const editingId = ref<string | null>(null);

const saving = ref(false);
const rRequired = (v: any) => (!!v || v === 0 ? true : 'Required');
const canCreate = computed(() => form.rate_unit && form.rate_amount !== null && form.effective_from);

onMounted (() => {
  load();
});

const load = async () => {
  try {
    loadingStore.start();
    const r = await $axios.get(`/operation-rate/all/?operation_id=${props.operation!.id}`);
    rates.value = r.data || [];
  } catch (error: any) {
    if (error.response?.status === 404) {
      rates.value = [];
    } else {
      alertStore.showErrorAlert('Failed to load rates');
    }
  } finally {
    loadingStore.stop();
  }
};

const saveRate = async () => {
  try {
    saving.value = true;
    const body = {
      operation_id: props.operation!.id,
      rate_unit: form.rate_unit,
      amount: form.rate_amount,
      effective_from: form.effective_from,
      effective_to: form.effective_to || null,
    };
    if (editingId.value) {
      // UPDATE
      await $axios.put(`/operation-rate/${editingId.value}`, body);
      alertStore.showSuccessAlert('Rate updated');
    } else {
      // CREATE
      await $axios.post(`/operation-rate/`, body);
      alertStore.showSuccessAlert('Rate saved');
    }
    await load();
    cancelEdit();
  } catch (e: any) {
    alertStore.showErrorAlert('Save failed', e?.response?.data?.detail || '');
  } finally {
    saving.value = false;
  }
};

const editRate = (item: any) => {

  editingId.value = item.id;
  form.rate_unit = item.rate_unit;
  form.rate_amount = item.amount;
  form.effective_from = (item.effective_from || '').slice(0, 10);
  form.effective_to = item.effective_to ? (item.effective_to || '').slice(0, 10) : '';
};

const cancelEdit = () => {
  editingId.value = null;
  form.rate_unit = 'day';
  form.rate_amount = null;
  form.effective_from = new Date().toISOString().slice(0, 10);
  form.effective_to = '';
};

const remove = async (id: string) => {
  if (!confirm('Delete this rate?')) return;
  try {
    await $axios.delete(`/operation-rate/${id}`);
    alertStore.showSuccessAlert('Deleted');
    await load();
  } catch {
    alertStore.showErrorAlert('Delete failed');
  }
};

</script>
