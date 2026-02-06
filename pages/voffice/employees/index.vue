<template>
  <v-container fluid class="pa-6">
    <div class="text-h6 text-sm-h4 font-weight-bold pb-4 d-none d-sm-block">Employee Management</div>

    <v-row class="mb-4">
      <v-spacer></v-spacer>
      <v-btn
        prepend-icon="mdi-account-plus-outline"
        color="primary"
        class="ml-2"
        @click="employeeCreate = true"
        :disabled="!hasPermission('employee_management', ['create'])"
      >
        Create Employee
      </v-btn>
    </v-row>

    <v-row class="elevation-2" style="border-top: 4px solid #4caf50">
      <v-data-table-server
        v-model:items-per-page="itemsPerPage"
        :key="smAndUp ? 'dt-desktop' : 'dt-mobile'"
        :headers="headers"
        :items="serverItems"
        :items-length="totalItems"
        :loading="loading"
        :search="search"
        item-value="id"
        @update:options="loadItems"
        class="elevation-0 green-table"
        style="background: linear-gradient(135deg, #f1f8e9 0%, #ffffff 100%)"
        striped="even"
      >
        <template #item.employee_id="{ item }">
          <code>{{ item.employee_id }}</code>
        </template>

        <template #item.name="{ item }">
          <span :class="isMobile ? 'mobile-employee-name' : ''">{{ item.name }}</span>
        </template>

        <template #item.hired_on="{ item }">
          {{ formatDate(item.hired_on) }}
        </template>

        <template #item.status="{ item }">
          <v-chip 
            :color="item.isActive ? 'green' : 'red'"
            :size="isMobile ? 'x-small' : 'default'"
            density="compact"
          >
            {{ item.isActive ? 'Active' : 'Inactive' }}
          </v-chip>
        </template>

        <!-- Has EPF column cell -->

        <template #item.has_epf="{ item }">
          <div v-if="!isMobile" class="d-flex flex-column align-center">
            <v-switch
              class="mx-2"
              color="indigo-darken-3"
              density="compact"
              hide-details
              :model-value="Boolean(item._hasEPF)"
              :disabled="!hasPermission('employee_management', ['create'])"
              @update:model-value="val => onToggleEPF(item, Boolean(val))"
            />
            <div class="text-caption text-medium-emphasis text-center mt-1">
              {{ epfLabel(item) }}
            </div>
          </div>
          <div v-else class="text-caption">
            {{ epfLabel(item) }}
          </div>
        </template>

        <template #item.actions="{ item }">
          <v-col v-if="!isMobile">
            <v-row justify="end">
            <v-btn
              size="small"
              class="mx-2"
              :color="item.isActive ? 'red' : 'green'"
              :disabled="!hasPermission('employee_management', ['update'])"
              @click="toggleActive(item)"
            >
              {{ item.isActive ? 'Deactivate' : 'Activate' }}
            </v-btn>

            <v-btn
              size="small"
              class="mx-2"
              color="warning"
              :disabled="!hasPermission('employee_management', ['update'])"
              @click="openAssignOps(item)"
            >
              assign operation(s)
            </v-btn>

            <!-- delete employee -->
            <template v-if="hasPermission('employee_management', ['delete']) && item.isActive === false">
              <v-btn
                size="small"
                class="mx-2"
                color="grey darken-1"
                :disabled="!hasPermission('employee_management', ['delete'])"
                @click="deleteEmployee(item)"
              >
                <v-icon>mdi-delete</v-icon>
              </v-btn>
            </template>
            </v-row>
          </v-col>
          
          <!-- Mobile menu -->
          <div v-else>
            <v-menu>
              <template v-slot:activator="{ props }">
                <v-btn
                  icon="mdi-dots-vertical"
                  size="x-small"
                  v-bind="props"
                  variant="text"
                  density="compact"
                ></v-btn>
              </template>
              <v-list density="compact">
                <!-- Info labels -->
                <v-list-item disabled>
                  <v-list-item-title class="text-caption text-medium-emphasis">
                    <strong>NIC:</strong> {{ item.nic || '—' }}
                  </v-list-item-title>
                </v-list-item>
                
                <v-list-item disabled>
                  <v-list-item-title class="text-caption text-medium-emphasis">
                    <strong>Phone:</strong> {{ item.phone || '—' }}
                  </v-list-item-title>
                </v-list-item>
                
                <v-divider></v-divider>
                
                <v-list-item
                  :disabled="!hasPermission('employee_management', ['create'])"
                  @click="onToggleEPF(item, !item._hasEPF)"
                >
                  <v-list-item-title>
                    <v-icon :color="item._hasEPF ? 'red' : 'indigo-darken-3'" size="small" class="mr-2">
                      {{ item._hasEPF ? 'mdi-close-circle' : 'mdi-plus-circle' }}
                    </v-icon>
                    {{ item._hasEPF ? 'Remove EPF' : 'Add EPF' }}
                  </v-list-item-title>
                </v-list-item>
                
                <v-divider></v-divider>
                
                <v-list-item
                  :disabled="!hasPermission('employee_management', ['update'])"
                  @click="toggleActive(item)"
                >
                  <v-list-item-title>
                    <v-icon :color="item.isActive ? 'red' : 'green'" size="small" class="mr-2">
                      {{ item.isActive ? 'mdi-cancel' : 'mdi-check-circle' }}
                    </v-icon>
                    {{ item.isActive ? 'Deactivate' : 'Activate' }}
                  </v-list-item-title>
                </v-list-item>
                
                <v-list-item
                  :disabled="!hasPermission('employee_management', ['update'])"
                  @click="openAssignOps(item)"
                >
                  <v-list-item-title>
                    <v-icon color="warning" size="small" class="mr-2">mdi-briefcase</v-icon>
                    Assign Operation(s)
                  </v-list-item-title>
                </v-list-item>
                
                <v-list-item
                  v-if="hasPermission('employee_management', ['delete']) && item.isActive === false"
                  :disabled="!hasPermission('employee_management', ['delete'])"
                  @click="deleteEmployee(item)"
                >
                  <v-list-item-title>
                    <v-icon color="grey" size="small" class="mr-2">mdi-delete</v-icon>
                    Delete
                  </v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>
          </div>
        </template>
      </v-data-table-server>

      <!-- Create Employee -->
      <CreateEmployee
        v-if="employeeCreate"
        :show="employeeCreate"
        @close="onCreateClosed"
        @created="onCreated"
      />

      <!-- Assign Operations -->
      <AssignOperation
        v-if="assignOpsDialog"
        :show="assignOpsDialog"
        :employee="selectedEmployee"
        @close="assignOpsDialog = false"
        @saved="onOpsSaved"
      />
    </v-row>
  </v-container>

  <!-- epf dialog -->
   <v-dialog v-model="basicDialog" max-width="420">
      <v-card>
        <v-card-title class="text-h6">Set Basic (EPF)</v-card-title>
        <v-card-text>
          <v-form ref="basicFormRef">
            <v-text-field
              label="Basic amount (per day)"
              v-model.number="basicAmount"
              type="number"
              min="0"
              step="0.01"
              required
              prepend-inner-icon="mdi-currency-usd"
            />
          </v-form>
          <div v-if="basicTarget" class="text-caption mt-2">
            Employee: <strong>{{ basicTarget.fname }} {{ basicTarget.lname || '' }}</strong>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="closeBasicDialog" :disabled="savingBasic">Cancel</v-btn>
          <v-btn color="primary" :loading="savingBasic" @click="submitBasic">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

</template>

<script setup lang="ts">
import AssignOperation from '~/components/employees/assignOperation.vue';
import CreateEmployee from '~/components/employees/createEmployee.vue';

definePageMeta({
  middleware: 'admin-auth',
  requiredPermissions: ['employee_management'],
});

const { hasPermission } = useAuth();
const { $axios } = useNuxtApp();
const loadingStore = useLoadingStore();
const alertStore = useAlertStore();

const employeeCreate = ref(false);
const assignOpsDialog = ref(false);
const selectedEmployee = ref<any | null>(null);

const itemsPerPage = ref(20);
const serverItems = ref<any[]>([]);
const loading = ref(true);
const totalItems = ref(0);
const search = ref('');

// EPF basic dialog state
const basicDialog = ref(false)
const basicAmount = ref<number | null>(null)
const basicTarget = ref<any | null>(null)
const basicFormRef = ref()
const savingBasic = ref(false)

import { useDisplay } from 'vuetify'

const { smAndUp, mobile } = useDisplay()
const isMobile = computed(() => mobile.value)

// const headers = ref([
//   { title: 'Emp ID', key: 'employee_id', align: 'start' as const, sortable: true },
//   { title: 'Name', key: 'name', align: 'start' as const, sortable: true },
//   { title: 'NIC', key: 'nic', align: 'start' as const, sortable: true },
//   { title: 'Phone', key: 'phone', align: 'start' as const, sortable: true },
//   { title: 'Hired On', key: 'hired_on', align: 'start' as const, sortable: true },
//   { title: 'Status', key: 'status', align: 'center' as const, sortable: true },
//   { title: 'Has EPF', key: 'has_epf', align: 'center' as const, sortable: false },
//   { title: 'Actions', key: 'actions', align: 'end' as const, sortable: false },
// ]);

const desktopHeaders = [
  { title: 'Emp ID',   key: 'employee_id', align: 'start' as const, sortable: true },
  { title: 'Name',     key: 'name',        align: 'start' as const, sortable: true },
  { title: 'NIC',      key: 'nic',         align: 'start' as const, sortable: true },
  { title: 'Phone',    key: 'phone',       align: 'start' as const, sortable: true },
  { title: 'Hired On', key: 'hired_on',    align: 'start' as const, sortable: true },
  { title: 'Status',   key: 'status',      align: 'center' as const, sortable: true },
  { title: 'Has EPF',  key: 'has_epf',     align: 'center' as const, sortable: false },
  { title: 'Actions',  key: 'actions',     align: 'end' as const,    sortable: false },
]

const mobileHeaders = desktopHeaders.filter(
  h => !['employee_id', 'nic', 'hired_on', 'phone'].includes(h.key as string)
)

const headers = ref(mobileHeaders)

// keep headers in sync with breakpoint
watchEffect(() => {
  headers.value = smAndUp.value ? desktopHeaders : mobileHeaders
})

// also re-evaluate once on mount (SSR safety)
onMounted(() => {
  headers.value = smAndUp.value ? desktopHeaders : mobileHeaders
})

const epfLabel = (it: any) =>
  it._hasEPF ? `Basic salary: ${it._basic_amount?.toFixed(2)}` : 'Add EPF'

const formatDate = (d?: string) => (d ? new Date(d).toISOString().slice(0, 10) : '-');

const fetchEmployees = async ({ page, itemsPerPage, sortBy }: { page: number; itemsPerPage: number; sortBy?: any[] }) => {
  try {
    const token = useCookie('access_token');
    const config = useRuntimeConfig();
    const skip = (page - 1) * itemsPerPage;

    const url = `${config.public.apiBase}/employee/all?skip=${skip}&limit=${itemsPerPage}`;
    const res = await $fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token.value}`,
        'Content-Type': 'application/json',
      },
    });

    let items = (res as any[]).map(item => ({
      ...item,
      name: `${item.fname} ${item.lname || ''}`.trim()
    }));

    // Handle client-side sorting if sortBy is provided
    if (sortBy && sortBy.length > 0) {
      const { key, order } = sortBy[0];
      items.sort((a, b) => {
        let aVal = a[key];
        let bVal = b[key];

        // Handle null/undefined values
        if (aVal == null) return order === 'asc' ? -1 : 1;
        if (bVal == null) return order === 'asc' ? 1 : -1;

        // Convert to strings for comparison if needed
        if (typeof aVal === 'string') aVal = aVal.toLowerCase();
        if (typeof bVal === 'string') bVal = bVal.toLowerCase();

        if (aVal < bVal) return order === 'asc' ? -1 : 1;
        if (aVal > bVal) return order === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return { items, total: items.length < itemsPerPage ? skip + items.length : skip + 2000 };
  } catch (e) {
    return { items: [], total: 0 };
  }
};

const loadItems = (options = { page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] as any[] }) => {
  loading.value = true;
  fetchEmployees(options).then(({ items, total }) => {
    serverItems.value = items;
    Promise.all(
      serverItems.value.map((it) => ensureEpfState(it))
    ).catch(() => {})
    totalItems.value = total; 
    loading.value = false;
  });
};

onMounted(() => loadItems());

/** Ensure current EPF state for a row (lazy fetch). */
const ensureEpfState = async (item: any) => {
  if (item._hasEPF !== undefined) return
  try {
    const r = await $axios.get(`/employee/${item.id}/basic`)
    // API may return null or an object
    const data = r.data
    if (data && typeof data === 'object' && 'basic_amount' in data) {
      item._hasEPF = true
      item._basic_amount = Number(data.basic_amount)
    } else {
      item._hasEPF = false
      item._basic_amount = null
    }
  } catch {
    // 404 or any error -> treat as not set
    item._hasEPF = false
    item._basic_amount = null
  }
}

/** Handle switch toggle: ON -> open dialog, OFF -> delete EPF (after confirm). */
const onToggleEPF = async (item: any, val: boolean) => {
  // make sure we know current state
  await ensureEpfState(item)

  if (val) {
    // Open dialog to set basic
    basicTarget.value = item
    basicAmount.value = item._basic_amount ?? null
    basicDialog.value = true
  } else {
    // Turn off EPF -> delete basic record
    if (!confirm(`Remove EPF basic for ${item.fname} ${item.lname || ''}?`)) return
    try {
      loadingStore.start()
      await $axios.delete(`/employee/${item.id}/basic`)
      item._hasEPF = false
      item._basic_amount = null
      alertStore.showSuccessAlert('EPF removed')
    } catch (e: any) {
      alertStore.showErrorAlert('Failed to remove EPF: ' + (e?.message || 'Error'))
    } finally {
      loadingStore.stop()
    }
  }
}

const closeBasicDialog = () => {
  basicDialog.value = false
  basicTarget.value = null
  basicAmount.value = null
}

/** Save basic via POST /employee/{id}/basic (your current endpoint). */
const submitBasic = async () => {
  if (!basicTarget.value) return
  const amt = Number(basicAmount.value)
  if (Number.isNaN(amt) || amt < 0) {
    alertStore.showErrorAlert('Please enter a valid, non-negative basic amount.')
    return
  }
  try {
    savingBasic.value = true
    const r = await $axios.post(`/employee/${basicTarget.value.id}/basic`, {
      basic_amount: amt,
    })
    // update row state
    basicTarget.value._hasEPF = true
    basicTarget.value._basic_amount = Number(r.data?.basic_amount ?? amt)
    alertStore.showSuccessAlert('EPF basic saved')
    closeBasicDialog()
  } catch (e: any) {
    alertStore.showErrorAlert('Failed to save basic: ' + (e?.message || 'Error'))
  } finally {
    savingBasic.value = false
  }
}

const toggleActive = async (emp: any) => {
  const statusName = emp.isActive ? 'deactivate' : 'activate';
  if (!confirm(`\nAre you sure you want to ${statusName} ${emp.fname} ${emp.lname || ''}?\n`)) return;

  try {
    loadingStore.start();
    const body = { isActive: emp.isActive ? 0 : 1 };
    const r = await $axios.put(`/employee/${emp.employee_id}`, body);
    if (r.status === 200) {
      alertStore.showSuccessAlert('Status updated successfully');
      loadItems({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] });
    } else {
      throw new Error('Failed');
    }
  } catch (e: unknown) {
    const msg =
      e instanceof Error ? e.message : typeof e === 'string' ? e : JSON.stringify(e);
    alertStore.showErrorAlert('Status update failed: ' + msg);
  } finally {
    loadingStore.stop();
  }
};

const deleteEmployee = async (emp: any) => {
  if (!confirm(`\nAre you sure you want to delete ${emp.fname} ${emp.lname || ''}?\n`)) return;

  try {
    loadingStore.start();
    const r = await $axios.delete(`/employee/${emp.employee_id}`);
    if (r.status === 200) {
      alertStore.showSuccessAlert('Employee deleted successfully');
      loadItems({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] });
    } else {
      throw new Error('Failed');
    }
  } catch (e: unknown) {
    const msg =
      e instanceof Error ? e.message : typeof e === 'string' ? e : JSON.stringify(e);
    alertStore.showErrorAlert('Delete failed: ' + msg);
  } finally {
    loadingStore.stop();
  }
};

const openAssignOps = (emp: any) => {
  selectedEmployee.value = emp;
  assignOpsDialog.value = true;
};

const epfmodel = ref(false);

const onCreateClosed = () => (employeeCreate.value = false);
const onCreated = () => {
  employeeCreate.value = false;
  loadItems({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] });
};
const onOpsSaved = () => {
  assignOpsDialog.value = false;
  loadItems({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] });
};
</script>

<style scoped>
@media (max-width: 600px) {
  /* Mobile employee name - standard readable size */
  .mobile-employee-name {
    font-size: 0.875rem !important;
    font-weight: 500;
    line-height: 1.5;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 250px;
    display: block;
  }

  /* Remove padding from table cells */
  :deep(.v-data-table__td) {
    padding: 0px 4px !important;
    height: 21px !important;
    max-height: 21px !important;
  }

  :deep(.v-data-table__th) {
    padding: 4px 4px !important;
  }

  /* Reduce v-select field height and padding */
  :deep(.v-select .v-field) {
    min-height: 21px !important;
    height: 21px !important;
  }

  :deep(.v-select .v-field__field) {
    height: 21px !important;
    padding-top: 2px !important;
    padding-bottom: 2px !important;
  }

  :deep(.v-select .v-field__input) {
    min-height: 21px !important;
    padding: 2px 4px !important;
  }

  :deep(.v-select .v-field__append-inner) {
    padding-top: 4px !important;
  }

  /* Reduce text field height to match row height */
  :deep(.v-text-field .v-field) {
    min-height: 21px !important;
    height: 21px !important;
  }

  :deep(.v-text-field .v-field__field) {
    height: 21px !important;
    padding-top: 0px !important;
    padding-bottom: 0px !important;
  }

  :deep(.v-text-field .v-field__input) {
    min-height: 21px !important;
    height: 21px !important;
    padding: 0px 4px !important;
    line-height: 21px !important;
  }

  :deep(.v-text-field input) {
    height: 21px !important;
    line-height: 21px !important;
    padding: 0px 4px !important;
  }

  /* Reduce checkbox/switch height to match row height */
  :deep(.v-checkbox),
  :deep(.v-switch) {
    height: 27px !important;
  }

  :deep(.v-checkbox .v-selection-control),
  :deep(.v-switch .v-selection-control) {
    min-height: 27px !important;
    height: 27px !important;
  }

  :deep(.v-checkbox .v-icon),
  :deep(.v-switch .v-icon) {
    font-size: 20px !important;
  }

  /* Hide input details/messages */
  :deep(.v-input__details) {
    display: none !important;
  }

  :deep(.v-messages) {
    display: none !important;
  }

  /* Mobile-specific font sizes */
  :deep(.v-data-table) {
    font-size: 0.65rem;
  }

  :deep(.v-field__input) {
    font-size: 0.65rem;
  }

  :deep(.v-select .v-field) {
    font-size: 0.65rem;
  }

  :deep(.v-btn) {
    font-size: 0.65rem;
  }

  :deep(.v-chip) {
    font-size: 0.65rem;
  }

  /* Hide number input arrows on mobile */
  :deep(input[type="number"]::-webkit-outer-spin-button),
  :deep(input[type="number"]::-webkit-inner-spin-button) {
    -webkit-appearance: none;
    margin: 0;
  }

  :deep(input[type="number"]) {
    -moz-appearance: textfield;
    appearance: textfield;
  }

  :deep(.v-data-table-header) {
    white-space: nowrap;
  }
}
</style>
