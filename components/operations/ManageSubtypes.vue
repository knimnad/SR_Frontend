<template>
  <v-dialog :model-value="show" max-width="1000" @update:model-value="$emit('close')">
    <v-card>
      <v-card-title class="text-h6">Subtypes — {{ operation?.name }} ({{ operation?.code }})</v-card-title>
      <v-divider />
      <v-card-text>
        <!-- add / update subtype -->
        <v-row class="mb-4" align="end">
          <v-col cols="12" md="2">
            <v-text-field v-model="subForm.code" label="Code (e.g., cpsw)" :rules="[rRequired]" />
          </v-col>
          <v-col cols="12" md="4">
            <v-text-field v-model="subForm.name" label="Name" :rules="[rRequired]" />
          </v-col>
          <v-col cols="12" md="2">
            <v-text-field v-model.number="subForm.display_order" type="number" label="Display Order" />
          </v-col>
          <v-col cols="12" md="2">
            <v-switch color=success v-model="subForm.isActive" label="Active?" />
          </v-col>
          <v-col cols="12" md="2" class="text-right">
            <v-btn color="primary" :loading="savingSub" @click="saveSubtype">{{ subForm.id ? 'Save' : 'Add' }}</v-btn>
          </v-col>
        </v-row>

        <v-data-table :headers="subHeaders" :items="sortedSubtypes" item-key="id" density="comfortable">
          <template #item.order="{ item }">
            <div class="d-flex align-center ga-1">
              <v-text-field
                :model-value="item.display_order"
                @update:model-value="updateDisplayOrder(item, $event)"
                type="number"
                density="compact"
                hide-details
                style="width: 60px;"
              />
              <v-btn 
                icon="mdi-arrow-up" 
                size="x-small" 
                variant="text"
                :disabled="isFirstSubtype(item)"
                @click="moveSubtype(item, 'up')"
              />
              <v-btn 
                icon="mdi-arrow-down" 
                size="x-small" 
                variant="text"
                :disabled="isLastSubtype(item)"
                @click="moveSubtype(item, 'down')"
              />
            </div>
          </template>
          <template #item.actions="{ item }">
            <v-btn size="small" class="mr-2" color="indigo" @click="editSubtype(item)">edit</v-btn>
            <v-btn size="small" color="error" @click="removeSubtype(item.id)">delete</v-btn>
            <v-btn size="small" color="teal" @click="openRates(item)">rates</v-btn>
          </template>
        </v-data-table>

        <!-- drawer for subtype rates -->
        <v-navigation-drawer v-model="ratesDrawer" location="right" width="420" temporary>
          <v-toolbar density="compact" title="Subtype Rates"></v-toolbar>
          <div class="pa-4">
            <div class="text-subtitle-1 mb-2">
              {{ currentSubtype?.name }} ({{ currentSubtype?.code }})
            </div>

            <v-row class="mb-3">
              <v-col cols="12">
                <v-select v-model="rateForm.unit" :items="subUnits" label="Unit" :rules="[rRequired]" />
              </v-col>
              <v-col cols="12">
                <v-text-field v-model.number="rateForm.amount" type="number" step="0.01" label="Amount" :rules="[rRequired]" />
              </v-col>
              <v-col cols="12">
                <v-text-field v-model="rateForm.effective_from" type="date" label="Effective From" :rules="[rRequired]" />
              </v-col>
              <v-col cols="12">
                <v-text-field v-model="rateForm.effective_to" type="date" label="Effective To (optional)" />
              </v-col>
              <v-col cols="12" class="text-right">
                <v-btn
                  v-if="editingRateId"
                  variant="text"
                  class="mr-2"
                  @click="cancelEditRate"
                >
                  cancel edit
                </v-btn>
                <v-btn color="primary" :loading="savingRate" @click="saveSubtypeRate">{{ editingRateId ? 'Save Changes' : 'Add / Update' }}</v-btn>
              </v-col>
            </v-row>

            <v-data-table :headers="rateHeaders" :items="subtypeRates" item-key="id" density="comfortable">
              <template #item.amount="{ item }">{{ Number(item.amount ?? item.rate_amount).toFixed(4) }}</template>
              <template #item.actions="{ item }">
                <v-btn size="small" class="mr-2" color="indigo" @click="editSubtypeRate(item)">edit</v-btn>
                <v-btn size="small" color="error" @click="removeSubtypeRate(item.id)">delete</v-btn>
              </template>
            </v-data-table>
          </div>
        </v-navigation-drawer>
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

const subtypes = ref<any[]>([]);
const subtypeRates = ref<any[]>([]);
const currentSubtype = ref<any | null>(null);
const ratesDrawer = ref(false);

const subHeaders = [
  { title: 'Order', key: 'order', width: '100px', sortable: false },
  { title: 'Code', key: 'code' },
  { title: 'Name', key: 'name' },
  { title: 'Active', key: 'isActive' },
  { title: 'Actions', key: 'actions', align: 'end', sortable: false },
] as const;

const rateHeaders = [
  { title: 'Unit', key: 'unit' },
  { title: 'Amount', key: 'amount' },
  { title: 'From', key: 'effective_from' },
  { title: 'To', key: 'effective_to' },
  { title: 'Actions', key: 'actions', align: 'end' },
] as const;

const subUnits = ['kg', 'gram', 'piece'];

const subForm = reactive({ id: null as number | null, code: '', name: '', isActive: true, display_order: 0 });
const savingSub = ref(false);

const rateForm = reactive({
  unit: 'kg',
  amount: null as any,
  effective_from: new Date().toISOString().slice(0, 10),
  effective_to: '' as string | null,
});
const savingRate = ref(false);
const editingRateId = ref<string | null>(null);

const rRequired = (v: any) => (!!v || v === 0 ? true : 'Required');

// Sort subtypes by display_order
const sortedSubtypes = computed(() => {
  return [...subtypes.value].sort((a, b) => {
    const orderA = Number(a.display_order ?? 0);
    const orderB = Number(b.display_order ?? 0);
    return orderA - orderB;
  });
});

const isFirstSubtype = (item: any) => {
  return sortedSubtypes.value.indexOf(item) === 0;
};

const isLastSubtype = (item: any) => {
  return sortedSubtypes.value.indexOf(item) === sortedSubtypes.value.length - 1;
};

const updateDisplayOrder = async (item: any, newOrder: any) => {
  const orderNum = Number(newOrder);
  if (isNaN(orderNum) || orderNum < 0) return;
  
  try {
    loadingStore.start();
    item.display_order = orderNum;
    
    // Update just this item
    await $axios.put(`/operation-subtype/${item.id}`, {
      operation_id: props.operation!.id,
      code: item.code,
      name: item.name,
      isActive: item.isActive ? 1 : 0,
      display_order: orderNum,
    });
    
    await loadSubtypes();
    alertStore.showSuccessAlert('Display order updated');
  } catch (e: any) {
    alertStore.showErrorAlert('Failed to update display order');
    await loadSubtypes();
  } finally {
    loadingStore.stop();
  }
};

const moveSubtype = async (item: any, direction: 'up' | 'down') => {
  const currentIndex = sortedSubtypes.value.indexOf(item);
  const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
  
  if (targetIndex < 0 || targetIndex >= sortedSubtypes.value.length) return;
  
  const currentItem = sortedSubtypes.value[currentIndex];
  const targetItem = sortedSubtypes.value[targetIndex];
  
  // Swap display_order values
  const tempOrder = currentItem.display_order;
  currentItem.display_order = targetItem.display_order;
  targetItem.display_order = tempOrder;
  
  // Send update to backend
  try {
    loadingStore.start();
    await $axios.put('/operation-subtype/reorder', [
      { id: currentItem.id, display_order: currentItem.display_order },
      { id: targetItem.id, display_order: targetItem.display_order }
    ]);
    
    await loadSubtypes();
    alertStore.showSuccessAlert('Order updated');
  } catch (e: any) {
    alertStore.showErrorAlert('Failed to update order');
    await loadSubtypes(); // Reload to revert UI changes
  } finally {
    loadingStore.stop();
  }
};

watch(
  () => props.show,
  (v) => { if (v && props.operation?.id) loadSubtypes(); },
  { immediate: false }
);

onMounted(() => {
  if (props.show && props.operation?.id) loadSubtypes();
});

const loadSubtypes = async () => {
  try {
    loadingStore.start();
    const r = await $axios.get(`/operation-subtype/all/?operation_id=${props.operation!.id}`);
    subtypes.value = r.data || [];
  } catch (e: any){
    if (e.response?.status === 404) {
      subtypes.value = [];
    } else {
    alertStore.showErrorAlert('Failed to load subtypes');
    }
  } finally {
    loadingStore.stop();
  }
};

const saveSubtype = async () => {
  try {
    savingSub.value = true;
    const body: any = {
      operation_id: props.operation!.id,
      code: subForm.code,
      name: subForm.name,
      isActive: subForm.isActive ? 1 : 0,
      display_order: subForm.display_order ?? 0,
    };
    // Set display_order at end for new items if not manually set
    if (!subForm.id && subForm.display_order === 0) {
      body.display_order = subtypes.value.length;
    }
    if (subForm.id) {
      await $axios.put(`/operation-subtype/${subForm.id}`, body);
    } else {
      await $axios.post(`/operation-subtype`, body);
    }
    alertStore.showSuccessAlert('Subtype saved');
    Object.assign(subForm, { id: null, code: '', name: '', isActive: true, display_order: 0 });
    await loadSubtypes();
  } catch (e: any) {
    alertStore.showErrorAlert('Save failed', e?.response?.data?.detail || '');
  } finally {
    savingSub.value = false;
  }
};

const editSubtype = (st: any) => {
  Object.assign(subForm, { id: st.id, code: st.code, name: st.name, isActive: !!st.isActive, display_order: st.display_order ?? 0 });
};

const removeSubtype = async (id: number) => {
  if (!confirm('Delete this subtype?')) return;
  try {
    await $axios.delete(`/operation-subtype/${id}`);
    alertStore.showSuccessAlert('Deleted');
    await loadSubtypes();
  } catch {
    alertStore.showErrorAlert('Delete failed');
  }
};

const openRates = async (st: any) => {
  currentSubtype.value = st;
  ratesDrawer.value = true;
  await loadSubtypeRates(st.id);
};

const loadSubtypeRates = async (subtypeId: number) => {
  try {
    // const r = await $axios.get(`/operation/subtypes/${subtypeId}/rates`);
    const r = await $axios.get(`/operation-subtype-rate/all/?subtype_id=${subtypeId}`);
    subtypeRates.value = r.data || [];
  } catch (e: any){
    if (e.response?.status === 404) {
      subtypes.value = [];
    } else {
    alertStore.showErrorAlert('Failed to load subtypes');
    }
  }
};

const saveSubtypeRate = async () => {
  if (!currentSubtype.value) return;
  try {
    savingRate.value = true;
    const body = {
      subtype_id: currentSubtype.value.id,
      unit: rateForm.unit,
      amount: rateForm.amount,
      effective_from: rateForm.effective_from,
      effective_to: rateForm.effective_to || null,
    };
    if (editingRateId.value) {
      // UPDATE
      await $axios.put(`/operation-subtype-rate/${editingRateId.value}`, body);
      alertStore.showSuccessAlert('Rate updated');
    } else {
      // CREATE
      await $axios.post(`/operation-subtype-rate`, body);
      alertStore.showSuccessAlert('Rate saved');
    }
    await loadSubtypeRates(currentSubtype.value.id);
    cancelEditRate();
  } catch (e: any) {
    alertStore.showErrorAlert('Save failed', e?.response?.data?.detail || '');
  } finally {
    savingRate.value = false;
  }
};

const editSubtypeRate = (item: any) => {
  editingRateId.value = item.id;
  rateForm.unit = item.unit;
  rateForm.amount = item.amount ?? item.rate_amount;
  rateForm.effective_from = (item.effective_from || '').slice(0, 10);
  rateForm.effective_to = item.effective_to ? (item.effective_to || '').slice(0, 10) : '';
};

const cancelEditRate = () => {
  editingRateId.value = null;
  rateForm.unit = 'kg';
  rateForm.amount = null;
  rateForm.effective_from = new Date().toISOString().slice(0, 10);
  rateForm.effective_to = '';
};

const removeSubtypeRate = async (id: string) => {
  if (!confirm('Delete this rate?')) return;
  try {
    await $axios.delete(`/operation-subtype-rate/${id}`);
    alertStore.showSuccessAlert('Deleted');
    if (currentSubtype.value) await loadSubtypeRates(currentSubtype.value.id);
  } catch {
    alertStore.showErrorAlert('Delete failed');
  }
};
</script>
