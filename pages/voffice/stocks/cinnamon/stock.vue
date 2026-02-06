<template>
  <!-- breadcrumbs -->
  <v-breadcrumbs :items="items"/>

  <!-- page title -->
  <v-container fluid class="pa-6">
    <h1 class="text-h4 font-weight-bold mb-4">Cinnamon</h1>

    <v-expansion-panels multiple variant="inset" v-model="expanded">

      <!-- RAW STOCK MOVEMENTS PANEL -->
      <v-expansion-panel class="mb-6">
        <v-expansion-panel-title>
          🌿 Raw Stock Movements (Harvesting & Factory Processing)
        </v-expansion-panel-title>

        <v-expansion-panel-text>

        <!-- buttons -->
        <v-row class="mb-4" align="center" justify="space-between">

          <!-- Month Picker -->
          <v-col cols="12" md="3">
            <v-menu
              v-model="monthMenu"
              :close-on-content-click="false"
              transition="scale-transition"
              offset-y
              min-width="290px"
            >
              <template #activator="{ props }">
                <v-text-field
                  v-bind="props"
                  v-model="uiMonth"
                  label="Select Month"
                  prepend-icon="mdi-calendar-month"
                  readonly
                />
              </template>

              <v-date-picker
                v-model="uiMonth"
                type="month"
                title="Select Month"
                @update:model-value="onMonthChange"
              />

            </v-menu>
          </v-col>

          <!-- MONTHLY SUMMARY -->
          <v-row class="mb-4" justify="space-evenly">

              <v-chip color="primary">
                <strong>Total Harvestings:</strong> {{ monthlySummary.total_in }} Kg
              </v-chip>

              <v-chip color="primary">
                <strong>Total Factory Processings:</strong> {{ monthlySummary.total_out }} Kg
              </v-chip>

          </v-row>

          <v-spacer />

          <!-- Harvest Button -->
          <v-btn
            prepend-icon="mdi-sprout-outline"
            color="primary"
            class="w-100 w-md-auto"
            @click="openCreateHarvesting()"
          >
            Cinnamon Harvesting
          </v-btn>

          <!-- Raw to Factory Button -->
          <v-btn
            prepend-icon="mdi-tractor-variant"
            color="primary"
            class="w-100 w-md-auto ml-4"
            @click="openCreateRawIntoFac()"
          >
            Out to Factory Processing
          </v-btn>
        </v-row>

        <!-- TABLE -->
        <v-row class="elevation-2 mb-1" style="border-top: 4px solid #4caf50">
          <v-data-table
            :headers="headers"
            :items="serverItems"
            :loading="loading"
            class="elevation-0 green-table"
            item-value="date"
            hover
          >
            <template #item="{ item }">
              <tr
                :class="{
                  'harvesting-row': item.harvesting > 0 && item.factory_processing === 0,
                  'processing-row': item.factory_processing > 0 && item.harvesting === 0,
                  'mixed-row': item.harvesting > 0 && item.factory_processing > 0
                }"
              >
                <!-- DATE + ICONS -->
                <td class="d-flex align-center">
                  {{ item.date }}


                  <v-icon
                    v-if="item.harvesting > 0"
                    color="green-darken-2"
                    size="20"
                    class="ml-2"
                  >
                    mdi-sprout-outline
                  </v-icon>

                  <v-icon
                    v-if="item.factory_processing > 0"
                    color="orange-darken-2"
                    size="20"
                    class="ml-2"
                  >
                    mdi-tractor-variant
                  </v-icon>
                </td>

                <td class="text-end">{{ item.factory_processing }}</td>
                <td class="text-end">{{ item.harvesting }}</td>
                <td>{{ item.location }}</td>
                <td class="text-center">
                  
                  <v-btn
                    v-if="item.factory_processing > 0"
                    icon="mdi-pencil"
                    size="small"
                    color="orange-darken-2"
                    variant="text"
                    @click="openEditRecord(item, 'factory')"
                  >
                    <v-icon>mdi-pencil</v-icon>
                    <v-tooltip activator="parent" location="top">Edit Factory Processing</v-tooltip>
                  </v-btn>

                  <v-btn
                    v-if="item.harvesting > 0"
                    icon="mdi-pencil"
                    size="small"
                    color="green-darken-2"
                    variant="text"
                    @click="openEditRecord(item, 'harvesting')"
                  >
                    <v-icon>mdi-pencil</v-icon>
                    <v-tooltip activator="parent" location="top">Edit Harvesting</v-tooltip>
                  </v-btn>
                  
                </td>
              </tr>
            </template>
          </v-data-table>
        </v-row>

        </v-expansion-panel-text>
      </v-expansion-panel>

       <!-- QUILL BATCHES PANEL -->
      <v-expansion-panel>
        <v-expansion-panel-title>
          🪵 Cinnamon Quill Batches
        </v-expansion-panel-title>

        <v-expansion-panel-text>

          <v-row class="mb-4" align="center" justify="space-between">

            <!-- Month Picker -->
            <v-col cols="12" md="3">
              <v-menu
                v-model="quillMonthMenu"
                :close-on-content-click="false"
                transition="scale-transition"
                offset-y
                min-width="290px"
              >
                <template #activator="{ props }">
                  <v-text-field
                    v-bind="props"
                    v-model="uiQuillMonth"
                    label="Select Month"
                    prepend-icon="mdi-calendar-month"
                    readonly
                  />
                </template>

                <v-date-picker
                  v-model="uiQuillMonth"
                  type="month"
                  title="Select Month"
                  @update:model-value="onQuillMonthChange"
                />

              </v-menu>
            </v-col>

            <!-- MONTHLY SUMMARY QUILL BATCH-->
            <v-chip color="primary">
              <strong>Total Quill Output:</strong> {{ quillSummary.output_weight }} Kg
            </v-chip>

            <v-spacer />

            <!-- CREATE BATCH BUTTON -->
            <v-btn
              prepend-icon="mdi-plus"
              color="primary"
              class="w-100 w-md-auto"
              @click="openCreateQuillBatch"
            >
              Add Quill Batch
            </v-btn>
          </v-row>

          <!-- QUILL BATCHES TABLE -->
          <v-row class="elevation-2 mb-1" style="border-top: 4px solid #4caf50">
            <v-data-table
              :headers="quillHeaders"
              :items="quillItems"
              :loading="quillLoading"
              class="elevation-0 green-table"
              item-value="id"
              hover
            >
                <template v-slot:item="{ item }">
                  <tr>
                    <td>{{ item.date }}</td>
                    <td>{{ item.lot_number }}</td>
                    <td>{{ item.batch_number }}</td>
                    <td class="text-end">{{ item.moisture_pct }}</td>
                    <td class="text-end">{{ item.output_weight }}</td>
                    <td>{{ item.location }}</td>
                    <td class="text-center">
                      <v-btn
                        icon="mdi-pencil"
                        size="small"
                        color="primary"
                        variant="text"
                        @click="openEditQuillBatch(item)"
                      >
                        <v-icon>mdi-pencil</v-icon>
                        <v-tooltip activator="parent" location="top">Edit Quill Batch</v-tooltip>
                      </v-btn>
                    </td>
                  </tr>
                </template>
              </v-data-table>
          </v-row>

        </v-expansion-panel-text>
      </v-expansion-panel>


    </v-expansion-panels>

    <!-- ----------------------------------------- -->

    <!-- MODALS -->
    <CreateRaw
      v-if="createHarvestingRecord"
      :show="createHarvestingRecord"
      @close="createHarvestingRecord = false"
      @created="onCreated"
    />

    <RawToFac
      v-if="createRawintoFacRecord"
      :show="createRawintoFacRecord"
      @close="createRawintoFacRecord = false"
      @created="onCreated"
    />

    <!-- EDIT MODALS -->
    <CreateRaw
      v-if="editHarvestingRecord"
      :show="editHarvestingRecord"
      :editData="editingItem"
      @close="editHarvestingRecord = false; editingItem = null"
      @created="onCreated"
    />

    <RawToFac
      v-if="editRawintoFacRecord"
      :show="editRawintoFacRecord"
      :editData="editingItem"
      @close="editRawintoFacRecord = false; editingItem = null"
      @created="onCreated"
    />

    <!-- MODAL FOR CREATE QUILL BATCH -->
    <CreateQuillBatch
      v-if="createQuillBatchDialog"
      :show="createQuillBatchDialog"
      @close="createQuillBatchDialog = false"
      @created="onQuillBatchCreated"
    />

    <!-- EDIT QUILL BATCH MODAL -->
    <CreateQuillBatch
      v-if="editQuillBatchDialog"
      :show="editQuillBatchDialog"
      :editData="editingQuillItem"
      @close="editQuillBatchDialog = false; editingQuillItem = null"
      @created="onQuillBatchCreated"
    />

  </v-container>
</template>

<script setup lang="ts">
import CreateRaw from '~/components/stocks/cinnamon/CreateRaw.vue'
import RawToFac from '~/components/stocks/cinnamon/RawToFac.vue'
import CreateQuillBatch from '~/components/stocks/cinnamon/CreateQuillBatch.vue'

const { $axios } = useNuxtApp()

// ---------------- TYPE DEFINITIONS ----------------
interface Movement {
  id: number
  date: string
  movement_type: "IN" | "OUT"
  qty: number
  reference_type: "harvesting" | "raw_to_quill"
  reference_id: number
}

interface CinnamonRow {
  date: string
  factory_processing: number
  harvesting: number
  location: string
  harvesting_ref_id?: number
  factory_ref_id?: number
}

// ---------------- STATES ----------------
const monthMenu = ref(false)
const quillMonthMenu = ref(false)
const uiMonth = ref<string>(new Date().toISOString().slice(0, 7)) // "2025-01"
const uiQuillMonth = ref<string>(new Date().toISOString().slice(0, 7))
const selectedYear = computed(() => Number(uiMonth.value.split("-")[0]))
const selectedMonth = computed(() => Number(uiMonth.value.split("-")[1]))
const selectedQuillYear = computed(() => Number(uiQuillMonth.value.split("-")[0]))
const selectedQuillMonth = computed(() => Number(uiQuillMonth.value.split("-")[1]))

const createHarvestingRecord = ref(false)
const createRawintoFacRecord = ref(false)
const editHarvestingRecord = ref(false)
const editRawintoFacRecord = ref(false)
const editingItem = ref<any>(null)

const serverItems = ref<CinnamonRow[]>([])
const loading = ref(true)

// QUILL BATCH STATES
const quillItems = ref<any[]>([])
const quillLoading = ref(false)
const createQuillBatchDialog = ref(false)
const editQuillBatchDialog = ref(false)
const editingQuillItem = ref<any>(null)

const quillHeaders = ref([
  { title: "Date", key: "date", align: "start" },
  { title: "Lot No", key: "lot_number", align: "start" },
  { title: "Batch No", key: "batch_number", align: "start" },
  { title: "Moisture (%)", key: "moisture_pct", align: "end" },
  { title: "Output Weight (Kg)", key: "output_weight", align: "end" },
  { title: "Location", key: "location", align: "start" },
  { title: "Actions", key: "actions", align: "center", sortable: false },
] as const)

const headers = ref([
  { title: "Date", key: "date", align: "start" },
  { title: "Factory Processing (Kg)", key: "factory_processing", align: "end" },
  { title: "Harvesting (Kg)", key: "harvesting", align: "end" },
  { title: "Location", key: "location", align: "start" },
  { title: "Actions", key: "actions", align: "center", sortable: false },
] as const)

const items = [
  { title: 'Stock Management', disabled: false, href: '/voffice/stocks' },
  { title: 'Cinnamon', disabled: true, href: '#' },
]

const monthlySummary = ref({
  total_in: 0,
  total_out: 0,
})

const quillSummary = ref({
  output_weight: 0
})


// ---------------- HANDLERS ----------------
function onMonthChange(value: any) {
  const d = new Date(value)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, "0")

  uiMonth.value = `${year}-${month}`

  loadRawStocks()
}

function onQuillMonthChange(value: any) {
  const d = new Date(value)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, "0")

  uiQuillMonth.value = `${year}-${month}`

  loadQuillBatches()
  loadQuillSummary()
}


const expanded = ref([0]) 

const openCreateHarvesting = () => (createHarvestingRecord.value = true)
const openCreateRawIntoFac = () => (createRawintoFacRecord.value = true)
const openCreateQuillBatch = () => (createQuillBatchDialog.value = true)

const openEditQuillBatch = async (item: any) => {
  try {
    const res = await $axios.get(`/cinnamon/quill-batches/${item.id}`)
    editingQuillItem.value = res.data
    editQuillBatchDialog.value = true
  } catch (err) {
    console.error('Failed to fetch quill batch details:', err)
  }
}

const openEditRecord = async (item: CinnamonRow, type: 'harvesting' | 'factory') => {
  try {
    if (type === 'harvesting' && item.harvesting_ref_id) {
      const res = await $axios.get(`/cinnamon/harvesting/${item.harvesting_ref_id}`)
      editingItem.value = res.data
      editHarvestingRecord.value = true
    } else if (type === 'factory' && item.factory_ref_id) {
      const res = await $axios.get(`/cinnamon/raw-in-to-factory/${item.factory_ref_id}`)
      editingItem.value = res.data
      editRawintoFacRecord.value = true
    }
  } catch (err) {
    console.error('Failed to fetch record details:', err)
  }
}


const onCreated = () => {
  createHarvestingRecord.value = false
  createRawintoFacRecord.value = false
  editHarvestingRecord.value = false
  editRawintoFacRecord.value = false
  editingItem.value = null
  loadRawStocks()
}

const onQuillBatchCreated = () => {
  createQuillBatchDialog.value = false
  editQuillBatchDialog.value = false
  editingQuillItem.value = null
  loadQuillBatches()
  loadQuillSummary()
}

// ---------------- API HELPERS ----------------
const fetchMovements = async (): Promise<Movement[]> => {
  const res = await $axios.get(
    `/cinnamon/raw-stock-movements/month/${selectedYear.value}/${selectedMonth.value}`
  )
  return Array.isArray(res.data) ? res.data : []
}

const fetchReferenceDetails = async (movement: Movement) => {
  if (movement.reference_type === "harvesting") {
    const res = await $axios.get(`/cinnamon/harvesting/${movement.reference_id}`)
    return { location: res.data.location }
  }

  if (movement.reference_type === "raw_to_quill") {
    const res = await $axios.get(`/cinnamon/raw-in-to-factory/${movement.reference_id}`)
    return { location: res.data.from_location || "-" }
  }

  return { location: "-" }
}

const fetchMonthlySummary = async () => {
  try {
    const res = await $axios.get(
      `/cinnamon/raw-stock-movements/summary/${selectedYear.value}/${selectedMonth.value}`
    )

    monthlySummary.value = {
      total_in: res.data.total_in || 0,
      total_out: res.data.total_out || 0,
    }
  } catch (err) {
    console.error(err)
    monthlySummary.value = { total_in: 0, total_out: 0 }
  }
}

// FETCH QUILL BATCHES
const loadQuillBatches = async () => {
  quillLoading.value = true
  try {
    const res = await $axios.get(
      `/cinnamon/quill-batches/month/${selectedQuillYear.value}/${selectedQuillMonth.value}`
    )
    quillItems.value = Array.isArray(res.data) ? res.data : []
  } catch (err) {
    console.error(err)
    quillItems.value = []
  }
  quillLoading.value = false
}

const loadQuillSummary = async () => {
  try {
    const res = await $axios.get(
      `/cinnamon/quill-batches/summary/${selectedQuillYear.value}/${selectedQuillMonth.value}`
    )

    quillSummary.value = {
      output_weight: res.data.output_weight || 0
    }
  } catch (err) {
    console.error(err)
    quillSummary.value = { output_weight: 0 }
  }
}



// ---------------- DATA TRANSFORMATION ----------------
const transformMonthlyData = async (movements: Movement[]): Promise<CinnamonRow[]> => {
  const rows: Record<string, CinnamonRow> = {}

  for (const mov of movements) {
    const detail = await fetchReferenceDetails(mov)
    const date = mov.date

    if (!rows[date]) {
      rows[date] = {
        date,
        harvesting: 0,
        factory_processing: 0,
        location: detail.location || "-"
      }
    }

    if (mov.movement_type === "IN") {
      rows[date].harvesting += Number(mov.qty)
      rows[date].location = detail.location
      rows[date].harvesting_ref_id = mov.reference_id
    }

    if (mov.movement_type === "OUT") {
      rows[date].factory_processing += Number(mov.qty)
      rows[date].factory_ref_id = mov.reference_id
    }
  }

  return Object.values(rows).sort((a, b) => b.date.localeCompare(a.date))
}

// ---------------- LOAD DATA ----------------
const loadRawStocks = async () => {
  loading.value = true

  await fetchMonthlySummary() 
  const movements = await fetchMovements()
  serverItems.value = await transformMonthlyData(movements)

  loading.value = false
}


// initial load
onMounted(() => {
  loadRawStocks()
  loadQuillBatches()
})
</script>

<style>
.v-data-table tbody tr.harvesting-row {
  background-color: #e8f5e9 !important;
}
.v-data-table tbody tr.processing-row {
  background-color: #fff3e0 !important;
}
.v-data-table tbody tr.mixed-row {
  background-color: #e3f2fd !important;
}
.v-data-table tbody tr.quill-row {
  background-color: #fff3e0  !important; 
}
</style>
