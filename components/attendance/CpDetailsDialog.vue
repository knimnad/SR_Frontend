<template>
  <v-dialog :model-value="show" max-width="640" persistent>
    <v-card>
      <v-card-title class="text-h6">
        Subtype Details — {{ employee?.fname }} {{ employee?.lname || '' }} • {{ workDate }}
      </v-card-title>
      <v-divider />
      <v-card-text>
        <div class="text-caption mb-2">
          Enter quantities for the selected subtypes (kg / pieces as configured).
        </div>
        <v-row dense>
          <v-col v-for="(st, index) in sortedSubtypes" :key="st.id" cols="12">
            <v-text-field
              :label="`${st.display_order ?? index + 1}. ${st.name} (${st.code})`"
              v-model.number="local[st.id]"
              type="number"
              step="0.01"
              density="compact"
              hide-details
            />
          </v-col>
        </v-row>
      </v-card-text>
      <v-divider />
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="handleCancel">Cancel</v-btn>
        <v-btn color="primary" @click="apply">Apply</v-btn>
      </v-card-actions>
    </v-card>

    <!-- Confirmation Dialog -->
    <v-dialog v-model="showCancelConfirm" max-width="400" persistent>
      <v-card>
        <v-card-title class="text-h6">Discard Changes?</v-card-title>
        <v-card-text>
          You have unsaved changes. Are you sure you want to cancel without applying?
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="showCancelConfirm = false">No, Continue Editing</v-btn>
          <v-btn color="error" variant="text" @click="confirmCancel">Yes, Discard</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-dialog>
</template>

<script setup lang="ts">
type EmployeeRow = { id: number; fname: string; lname?: string };

const props = defineProps<{
  show: boolean;
  employee: EmployeeRow | null;
  operation: any | null;
  workDate: string;
  subtypes: Array<{ id: number; code: string; name: string; display_order?: number }>;
  modelValue: Array<{ subtype_id: number; quantity: number }>;
}>();
const emit = defineEmits<{ 
  (e: 'close', applied?: boolean): void; 
  (e: 'update:modelValue', v: any): void;
}>();

const local = reactive<Record<number, number>>({});
const initialValues = ref<Record<number, number>>({});
const showCancelConfirm = ref(false);

// Sort subtypes by display_order (ascending: 1, 2, 3, 4...)
const sortedSubtypes = computed(() => {
  return [...props.subtypes].sort((a, b) => {
    const orderA = Number(a.display_order ?? 0);
    const orderB = Number(b.display_order ?? 0);
    return orderA - orderB;
  });
});

watch(
  () => props.show,
  (v) => {
    if (!v) return;
    // Initialize local values using sortedSubtypes for proper ordering
    for (const st of sortedSubtypes.value) local[st.id] = 0;
    for (const item of props.modelValue || []) local[item.subtype_id] = Number(item.quantity) || 0;
    
    // Store initial values for comparison
    initialValues.value = { ...local };
  },
  { immediate: true }
);

function hasChanges(): boolean {
  // Check if any values have changed from initial
  for (const key in local) {
    if (local[key] !== (initialValues.value[key] || 0)) {
      return true;
    }
  }
  return false;
}

function handleCancel() {
  if (hasChanges()) {
    showCancelConfirm.value = true;
  } else {
    emit('close', false); // false = not applied
  }
}

function confirmCancel() {
  showCancelConfirm.value = false;
  emit('close', false); // false = not applied
}

function apply() {
  const out = Object.entries(local)
    .map(([k, v]) => ({ subtype_id: Number(k), quantity: Number(v) || 0 }))
    .filter(x => x.quantity > 0);
  emit('update:modelValue', out);
  emit('close', true); // true = applied
}
</script>
