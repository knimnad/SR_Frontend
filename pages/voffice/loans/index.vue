<template>
  <v-container fluid class="pa-6">
    <div class="text-h6 text-sm-h4 font-weight-bold pb-4 d-none d-sm-block">Loan Management</div>

    <!-- Toolbar -->
    <v-row class="mb-4" align="center" justify="space-between" no-gutters>
      <!-- Filters -->
      <v-col cols="12" md="8" lg="9">
        <v-row class="ga-2" align="center" justify="start">
          <v-col cols="12" sm="6" md="4" lg="3">
            <v-select
              v-model="statusFilter"
              :items="statusItems"
              label="Filter: Status"
              density="comfortable"
              clearable
              hide-details
            />
          </v-col>

          <v-col cols="12" sm="6" md="5" lg="4">
            <v-select
              v-model="employeeFilter"
              :items="employeeSelectItems"
              label="Filter: Employee"
              density="comfortable"
              clearable
              item-title="label"
              item-value="id"
              hide-details
            />
          </v-col>
        </v-row>
      </v-col>

      <!-- Action button -->
      <v-col cols="12" md="4" lg="3" class="d-flex justify-end mt-2 mt-md-0">
        <v-btn
          prepend-icon="mdi-cash-plus"
          color="primary"
          class="w-100 w-md-auto"
          :disabled="!hasPermission('loan_management', ['create'])"
          @click="openCreate()"
        >
          Create Loan
        </v-btn>
      </v-col>
    </v-row>

    <!-- Data Table -->
    <v-row class="elevation-2" style="border-top: 4px solid #4caf50">
      <v-data-table-server
        v-model:items-per-page="itemsPerPage"
        :headers="headers"
        :items="serverItems"
        :items-length="totalItems"
        :loading="loading"
        :search="search"
        item-value="id"
        class="elevation-0 green-table"
        style="background: linear-gradient(135deg, #f1f8e9 0%, #ffffff 100%)"
        striped="even"
        @update:options="loadLoans"
      >
        <template #item.employee="{ item }">
          <div class="d-flex flex-column" :class="{ 'mobile-loan-employee': isMobile }">
            <span class="font-weight-600">{{ employeeName(item.employee_id) }}</span>
            <code class="text-caption">#{{ item.employee_id }}</code>
          </div>
        </template>

        <template #item.start_date="{ item }">
          {{ formatDate(item.start_date) }}
        </template>

        <template #item.loan_amount="{ item }">
          {{ money(item.loan_amount) }}
        </template>

        <template #item.weekly_installment="{ item }">
          {{ money(item.weekly_installment) }}
        </template>

        <template #item.remaining_balance="{ item }">
          <v-chip 
            :color="Number(item.remaining_balance) > 0 ? 'deep-purple' : 'green'"
            :size="isMobile ? 'x-small' : 'small'"
            :density="isMobile ? 'compact' : 'default'"
          >
            {{ money(item.remaining_balance) }}
          </v-chip>
        </template>

        <template #item.status="{ item }">
          <v-chip 
            :color="statusColor(item.status)" 
            :size="isMobile ? 'x-small' : 'small'"
            :density="isMobile ? 'compact' : 'default'"
          >
            {{ item.status }}
          </v-chip>
        </template>

        <template #item.actions="{ item }">
          <div v-if="!isMobile">
            <v-row justify="end">
            <!-- Mark PAID -->
            <v-btn
              size="small"
              class="mx-2"
              color="green"
              prepend-icon="mdi-check-decagram"
              :disabled="!hasPermission('loan_management', ['update']) || item.status === 'PAID'"
              @click="markPaid(item)"
            >
              Mark Paid
            </v-btn>

            <!-- Close (manual) -->
            <v-btn
              size="small"
              class="mx-2"
              color="warning"
              prepend-icon="mdi-cancel"
              :disabled="!hasPermission('loan_management', ['update']) || item.status === 'CLOSED'"
              @click="closeLoan(item)"
            >
              Close
            </v-btn>

            <!-- Delete -->
            <v-btn
              size="small"
              class="mx-2"
              color="grey"
              :disabled="!hasPermission('loan_management', ['delete'])"
              @click="deleteLoan(item)"
            >
              <v-icon>mdi-delete</v-icon>
            </v-btn>
            </v-row>
          </div>
          <div v-else>
            <v-menu>
              <template #activator="{ props }">
                <v-btn icon="mdi-dots-vertical" size="x-small" variant="text" v-bind="props"></v-btn>
              </template>
              <v-list density="compact">
                <v-list-item v-if="item.notes" disabled>
                  <v-list-item-title class="text-caption font-weight-bold">Notes:</v-list-item-title>
                  <v-list-item-subtitle class="text-caption">{{ item.notes }}</v-list-item-subtitle>
                </v-list-item>
                <v-divider v-if="item.notes"></v-divider>
                <v-list-item
                  :disabled="!hasPermission('loan_management', ['update']) || item.status === 'PAID'"
                  @click="markPaid(item)"
                >
                  <template #prepend>
                    <v-icon size="small">mdi-check-decagram</v-icon>
                  </template>
                  <v-list-item-title>Mark Paid</v-list-item-title>
                </v-list-item>
                <v-list-item
                  :disabled="!hasPermission('loan_management', ['update']) || item.status === 'CLOSED'"
                  @click="closeLoan(item)"
                >
                  <template #prepend>
                    <v-icon size="small">mdi-cancel</v-icon>
                  </template>
                  <v-list-item-title>Close</v-list-item-title>
                </v-list-item>
                <v-list-item
                  :disabled="!hasPermission('loan_management', ['delete'])"
                  @click="deleteLoan(item)"
                >
                  <template #prepend>
                    <v-icon size="small">mdi-delete</v-icon>
                  </template>
                  <v-list-item-title>Delete</v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>
          </div>
        </template>
      </v-data-table-server>
    </v-row>

    <!-- Create Loan Dialog -->
    <CreateLoan
      v-if="createDialog"
      :show="createDialog"
      :employees="employeeSelectItems"
      @close="createDialog = false"
      @created="onCreated"
    />
  </v-container>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watchEffect } from 'vue'
import { useDisplay } from 'vuetify'
import CreateLoan from '~/components/loans/createLoan.vue';

definePageMeta({
  middleware: 'admin-auth',
  requiredPermissions: ['loan_management'],
})

const { hasPermission } = useAuth()
const { $axios } = useNuxtApp()
const loadingStore = useLoadingStore()
const alertStore = useAlertStore()
const { mobile } = useDisplay()

const isMobile = computed(() => mobile.value)

// Table state
const itemsPerPage = ref(20)
const serverItems = ref<any[]>([])
const loading = ref(true)
const totalItems = ref(0)
const search = ref('')

// Filters
const statusItems = ['ACTIVE', 'PAID', 'CLOSED', 'DEFAULTED']
const statusFilter = ref<string | null>(null)
const employeeFilter = ref<number | null>(null)

// Employees cache for dropdown + name lookup
const employeeSelectItems = ref<{ id: number; label: string }[]>([])
const employeeMap = ref<Record<number, string>>({})

// Dialog
const createDialog = ref(false)

const desktopHeaders = [
  { title: 'Loan ID', key: 'id', align: 'start' as const, sortable: true, width: 70 },
  { title: 'Employee', key: 'employee', align: 'start' as const, sortable: false },
  { title: 'Start Date', key: 'start_date', align: 'start' as const, sortable: true },
  { title: 'Loan Amount', key: 'loan_amount', align: 'end' as const, sortable: true },
  { title: 'Weekly Installment', key: 'weekly_installment', align: 'end' as const, sortable: true },
  { title: 'Remaining', key: 'remaining_balance', align: 'end' as const, sortable: true },
  { title: 'Status', key: 'status', align: 'center' as const, sortable: true },
  { title: 'Notes', key: 'notes', align: 'start' as const, sortable: false },
  { title: 'Actions', key: 'actions', align: 'end' as const, sortable: false },
]

const mobileHeaders = desktopHeaders.filter(h => h.key !== 'notes')

const headers = ref(desktopHeaders)

watchEffect(() => {
  headers.value = isMobile.value ? mobileHeaders : desktopHeaders
})

const formatDate = (d?: string) => (d ? new Date(d).toISOString().slice(0, 10) : '-')
const money = (v: number | string | null | undefined) =>
  v == null ? '-' : new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(v))

const statusColor = (status: string) => {
  switch (status) {
    case 'ACTIVE': return 'blue'
    case 'PAID': return 'green'
    case 'CLOSED': return 'grey'
    case 'DEFAULTED': return 'red'
    default: return 'primary'
  }
}

const employeeName = (id: number) => employeeMap.value[id] ?? `Employee #${id}`

const fetchEmployees = async () => {
  try {
    const res = await $axios.get('/employee/all?skip=0&limit=1000')
    const list = Array.isArray(res.data) ? res.data : []
    employeeSelectItems.value = list.map((e: any) => ({
      id: e.id,
      label: `${e.fname} ${e.lname || ''} (#${e.employee_id})`.trim(),
    }))
    employeeMap.value = Object.fromEntries(employeeSelectItems.value.map(i => [i.id, i.label]))
  } catch (e) {
    // fallback empty
    employeeSelectItems.value = []
    employeeMap.value = {}
  }
}

const fetchLoans = async ({ page, itemsPerPage }: { page: number; itemsPerPage: number }) => {
  try {
    const skip = (page - 1) * itemsPerPage
    const params: any = { skip, limit: itemsPerPage }
    if (statusFilter.value) params.status = statusFilter.value
    if (employeeFilter.value) params.employee_id = employeeFilter.value

    const qs = new URLSearchParams(params).toString()
    const res = await $axios.get(`/employee-loans?${qs}`)

    const items = Array.isArray(res.data) ? res.data : []
    // crude total estimation (same pattern you used)
    const total = items.length < itemsPerPage ? skip + items.length : skip + 2000
    return { items, total }
  } catch {
    return { items: [], total: 0 }
  }
}

const loadLoans = (options = { page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] as any[] }) => {
  loading.value = true
  fetchLoans(options).then(({ items, total }) => {
    serverItems.value = items
    totalItems.value = total
    loading.value = false
  })
}

// Actions
const openCreate = () => { createDialog.value = true }

const onCreated = () => {
  createDialog.value = false
  loadLoans({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] })
}

const markPaid = async (loan: any) => {
  if (!confirm(`Mark loan #${loan.id} as PAID? This will set remaining balance to 0.`)) return
  try {
    loadingStore.start()
    const r = await $axios.put(`/employee-loans/${loan.id}`, {
      status: 'PAID',
      remaining_balance: 0,
    })
    if (r.status === 200) {
      alertStore.showSuccessAlert('Loan marked as PAID')
      loadLoans({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] })
    } else throw new Error('Failed')
  } catch (e: any) {
    alertStore.showErrorAlert('Failed to mark PAID: ' + (e?.message || 'Error'))
  } finally {
    loadingStore.stop()
  }
}

const closeLoan = async (loan: any) => {
  if (!confirm(`Close loan #${loan.id}? Status will be set to CLOSED (no further auto-deductions).`)) return
  try {
    loadingStore.start()
    const r = await $axios.put(`/employee-loans/${loan.id}`, { status: 'CLOSED' })
    if (r.status === 200) {
      alertStore.showSuccessAlert('Loan closed')
      loadLoans({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] })
    } else throw new Error('Failed')
  } catch (e: any) {
    alertStore.showErrorAlert('Failed to close loan: ' + (e?.message || 'Error'))
  } finally {
    loadingStore.stop()
  }
}

const deleteLoan = async (loan: any) => {
  if (!confirm(`Delete loan #${loan.id}? This cannot be undone.`)) return
  try {
    loadingStore.start()
    const r = await $axios.delete(`/employee-loans/${loan.id}`)
    if (r.status === 200) {
      alertStore.showSuccessAlert('Loan deleted')
      loadLoans({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] })
    } else throw new Error('Failed')
  } catch (e: any) {
    alertStore.showErrorAlert('Delete failed: ' + (e?.message || 'Error'))
  } finally {
    loadingStore.stop()
  }
}

onMounted(async () => {
  await fetchEmployees()
  loadLoans()
})

// re-load when filters change
watch([statusFilter, employeeFilter], () => {
  loadLoans({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] })
})
</script>

<style scoped>
.mobile-loan-employee {
  font-size: 0.875rem;
  max-width: 250px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 600px) {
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

  /* Mobile-specific font sizes */
  :deep(.v-data-table) {
    font-size: 0.65rem;
  }

  :deep(.v-field__input) {
    font-size: 0.65rem;
  }

  :deep(.v-btn) {
    font-size: 0.65rem;
  }

  :deep(.v-chip) {
    font-size: 0.65rem;
  }

  :deep(.v-data-table-header) {
    white-space: nowrap;
  }
}
</style>
