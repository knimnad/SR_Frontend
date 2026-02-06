<template>
  <v-container fluid class="pa-6">
    <h1 class="text-h4 font-weight-bold mb-4">Create/Update EPF Configurations</h1>

    <!-- Top actions -->
    <v-row class="mb-4" align="center">
      <v-spacer />
      <v-btn
        prepend-icon="mdi-plus-circle"
        color="primary"
        class="ml-2"
        :disabled="!!activeEpf || !hasPermission('epf_config_control', ['create'])"
        @click="openCreateDialog()"
      >
        New EPF Config
      </v-btn>

      <v-btn
        prepend-icon="mdi-calendar-end-outline"
        color="warning"
        class="ml-2"
        :disabled="!activeEpf || !hasPermission('epf_config_control', ['update'])"
        @click="openCloseDialog()"
      >
        Close Active
      </v-btn>
    </v-row>

    <!-- Active EPF card -->
    <v-row>
      <v-col cols="12" md="6">
        <v-card class="mb-6">
        <v-card-title class="d-flex align-center">
          <v-icon class="mr-2">mdi-percent</v-icon>
          Active EPF Configuration
        </v-card-title>

        <v-card-text>
          <template v-if="activeEpf">
            <v-row>
              <v-col cols="12" sm="6">
                <div class="text-caption">Employee Rate</div>
                <div class="text-h6">{{ pct(activeEpf.epf_rate_employee) }}</div>
              </v-col>
              <v-col cols="12" sm="6">
                <div class="text-caption">Employer Rate</div>
                <div class="text-h6">{{ pct(activeEpf.epf_rate_employer) }}</div>
              </v-col>
            </v-row>
            <v-row class="mt-2">
              <v-col cols="12" sm="6">
                <div class="text-caption">Effective From</div>
                <div class="text-body-1">{{ fmtDate(activeEpf.effective_from) }}</div>
              </v-col>
              <v-col cols="12" sm="6">
                <div class="text-caption">Effective To</div>
                <div class="text-body-1">
                  <v-chip size="small" color="green" v-if="!activeEpf.effective_to">ACTIVE</v-chip>
                  <span v-else>{{ fmtDate(activeEpf.effective_to) }}</span>
                </div>
              </v-col>
            </v-row>
          </template>

          <template v-else>
            <div class="d-flex align-center ga-3">
              <v-icon color="grey">mdi-alert-circle-outline</v-icon>
              <span>No active EPF configuration.</span>
            </div>
          </template>
        </v-card-text>
      </v-card>

      </v-col>
    </v-row>

    <!-- History table -->
    <v-row class="elevation-2" style="border-top: 4px solid #4caf50">
      <v-data-table
        :headers="headers"
        :items="history"
        :loading="loadingHistory"
        class="elevation-0 green-table"
        style="background: linear-gradient(135deg, #f1f8e9 0%, #ffffff 100%)"
      >
        <template #top>
          <div class="text-h6 px-4 pt-4 pb-2">EPF History</div>
        </template>

        <template #item.epf_rate_employee="{ item }">
          {{ pct(item.epf_rate_employee) }}
        </template>
        <template #item.epf_rate_employer="{ item }">
          {{ pct(item.epf_rate_employer) }}
        </template>
        <template #item.effective_from="{ item }">
          {{ fmtDate(item.effective_from) }}
        </template>
        <template #item.effective_to="{ item }">
          <v-chip v-if="!item.effective_to" size="small" color="green">ACTIVE</v-chip>
          <span v-else>{{ fmtDate(item.effective_to) }}</span>
        </template>
      </v-data-table>
    </v-row>

    <!-- Create Dialog -->
    <v-dialog v-model="createDialog" max-width="520">
      <v-card>
        <v-card-title class="text-h6">New EPF Configuration</v-card-title>
        <v-card-text>
          <v-form @submit.prevent="submitCreate">
            <v-text-field
              v-model="createForm.epf_rate_employee"
              label="Employee Rate (%)"
              type="number"
              min="0"
              max="100"
              step="0.01"
              prepend-inner-icon="mdi-percent"
              :disabled="savingCreate"
              required
            />
            <v-text-field
              v-model="createForm.epf_rate_employer"
              label="Employer Rate (%)"
              type="number"
              min="0"
              max="100"
              step="0.01"
              prepend-inner-icon="mdi-percent"
              :disabled="savingCreate"
              required
            />
            <v-text-field
              v-model="createForm.effective_from"
              type="date"
              label="Effective From"
              prepend-inner-icon="mdi-calendar-start"
              :disabled="savingCreate"
              required
            />
            <v-alert
              v-if="activeEpf"
              type="info"
              variant="tonal"
              class="mt-2"
            >
              There is an active EPF config. You must close it before creating a new one.
            </v-alert>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="createDialog = false" :disabled="savingCreate">Cancel</v-btn>
          <v-btn color="primary" :loading="savingCreate" :disabled="!!activeEpf" @click="submitCreate">
            Create
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Close Dialog -->
    <v-dialog v-model="closeDialog" max-width="480">
      <v-card>
        <v-card-title class="text-h6">Close Active EPF</v-card-title>
        <v-card-text>
          <v-form @submit.prevent="submitClose">
            <v-text-field
              v-model="closeForm.effective_to"
              type="date"
              label="Effective To"
              prepend-inner-icon="mdi-calendar-end"
              :disabled="savingClose"
              required
            />
            <v-alert type="warning" variant="tonal" class="mt-2">
              Closing the active EPF will end its validity from the selected date.
              You can then create a new configuration.
            </v-alert>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="closeDialog = false" :disabled="savingClose">Cancel</v-btn>
          <v-btn color="warning" :loading="savingClose" :disabled="!activeEpf" @click="submitClose">
            Close Active
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
definePageMeta({
  middleware: 'admin-auth',
  requiredPermissions: ['epf_config_control'],
})

const { hasPermission } = useAuth()
const { $axios } = useNuxtApp()
const loadingStore = useLoadingStore()
const alertStore = useAlertStore()

type EPFRow = {
  id: number
  effective_from: string
  effective_to: string | null
  epf_rate_employee: number | string
  epf_rate_employer: number | string
  created_at: number
  updated_at: number
}

// State
const activeEpf = ref<EPFRow | null>(null)
const history = ref<EPFRow[]>([])
const loadingHistory = ref(false)

const headers = [
  { title: 'Employee %', key: 'epf_rate_employee', align: 'end' as const },
  { title: 'Employer %', key: 'epf_rate_employer', align: 'end' as const },
  { title: 'Effective From', key: 'effective_from', align: 'start' as const },
  { title: 'Effective To', key: 'effective_to', align: 'start' as const },
]

// Helpers
const todayISO = () => new Date().toISOString().slice(0, 10)
const fmtDate = (d?: string | null) => (d ? new Date(d).toISOString().slice(0, 10) : '-')
const pct = (v: number | string) =>
  `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 })}%`

// Loaders
const loadActive = async () => {
  try {
    const r = await $axios.get('/epf/active')
    activeEpf.value = r.data
  } catch (e: any) {
    // 404 means no active config
    activeEpf.value = null
  }
}

const loadHistory = async () => {
  loadingHistory.value = true
  try {
    const r = await $axios.get('/epf/history?skip=0&limit=200')
    history.value = Array.isArray(r.data) ? r.data : []
  } catch {
    history.value = []
  } finally {
    loadingHistory.value = false
  }
}

// Dialogs
const createDialog = ref(false)
const closeDialog = ref(false)

const createForm = reactive({
  epf_rate_employee: null as number | null,
  epf_rate_employer: null as number | null,
  effective_from: todayISO(),
})
const closeForm = reactive({
  effective_to: null,
})

const openCreateDialog = () => {
  createForm.epf_rate_employee = null
  createForm.epf_rate_employer = null
  createForm.effective_from = todayISO()
  createDialog.value = true
}
const openCloseDialog = () => {
  closeForm.effective_to = null
  closeDialog.value = true
}

// Actions
const savingCreate = ref(false)
const savingClose = ref(false)

const submitCreate = async () => {
  if (activeEpf.value) {
    alertStore.showErrorAlert('Close the active EPF before creating a new one.')
    return
  }
  if (
    createForm.epf_rate_employee == null ||
    createForm.epf_rate_employer == null ||
    !createForm.effective_from
  ) {
    alertStore.showErrorAlert('All fields are required')
    return
  }
  if (Number(createForm.epf_rate_employee) < 0 || Number(createForm.epf_rate_employee) > 100) {
    alertStore.showErrorAlert('Employee rate must be between 0 and 100')
    return
  }
  if (Number(createForm.epf_rate_employer) < 0 || Number(createForm.epf_rate_employer) > 100) {
    alertStore.showErrorAlert('Employer rate must be between 0 and 100')
    return
  }

  try {
    savingCreate.value = true
    loadingStore.start()
    await $axios.post('/epf/', {
      epf_rate_employee: Number(createForm.epf_rate_employee),
      epf_rate_employer: Number(createForm.epf_rate_employer),
      effective_from: createForm.effective_from,
    })
    alertStore.showSuccessAlert('EPF configuration created')
    createDialog.value = false
    await Promise.all([loadActive(), loadHistory()])
  } catch (e: any) {
    const msg = e?.response?.data?.detail || e?.message || 'Failed to create EPF'
    alertStore.showErrorAlert(msg)
  } finally {
    savingCreate.value = false
    loadingStore.stop()
  }
}

const submitClose = async () => {
  if (!activeEpf.value) {
    alertStore.showErrorAlert('No active EPF configuration to close')
    return
  }
  if (!closeForm.effective_to) {
    alertStore.showErrorAlert('Effective To date is required')
    return
  }

  try {
    savingClose.value = true
    loadingStore.start()
    await $axios.put('/epf/close-active', {
      effective_to: closeForm.effective_to,
    })
    alertStore.showSuccessAlert('Active EPF configuration closed')
    closeDialog.value = false
    await Promise.all([loadActive(), loadHistory()])
  } catch (e: any) {
    const msg = e?.response?.data?.detail || e?.message || 'Failed to close EPF'
    alertStore.showErrorAlert(msg)
  } finally {
    savingClose.value = false
    loadingStore.stop()
  }
}

onMounted(async () => {
  await Promise.all([loadActive(), loadHistory()])
})
</script>

<style scoped>
.green-table :deep(.v-data-table__th) {
  background-color: #e8f5e8 !important;
  color: #000000 !important;
  font-weight: 600 !important;
}
.green-table :deep(.v-data-table-header__content) {
  color: #000000 !important;
}
.green-table :deep(.v-data-table__tr:hover) {
  background-color: #f1f8e9 !important;
}
.green-table :deep(.v-data-table__tr:nth-child(even)) {
  background-color: #fafafa;
}
</style>
