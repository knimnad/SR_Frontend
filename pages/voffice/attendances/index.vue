<template>
  <v-container fluid class="pa-6">
    <div class="d-flex align-center justify-space-between pb-4">
      <div class="text-h6 text-sm-h4 font-weight-bold d-none d-sm-block">Attendance Management</div>
      <v-btn icon variant="text" @click="voiceOpen = true" :disabled="loading || !canEdit">
        <v-icon>mdi-microphone</v-icon>
      </v-btn>
    </div>

    <!-- Filters -->
    <v-row class="mb-4" align="center">
      <v-col cols="12" md="3">
        <v-text-field
          v-model="uiDate"
          type="date"
          :label="isMobile ? '' : 'small'"
          density="comfortable"
          @update:model-value="onDateChange"
          hide-details
        />
      </v-col>

      <v-spacer />

      <v-col cols="12" md="9" class="d-flex flex-wrap align-center ga-2">
        <v-btn
          v-for="op in opsWithOther"
          :key="opKey(op)"
          :color="activeOpKey === opKey(op) ? 'primary' : ''"
          variant="tonal"
          :size="isMobile ? 'small' : 'small'"
          @click="selectOperation(op)"
          class="text-body-2"
        >
          <span class="d-none d-sm-inline">{{ op.name }}</span>
          <span class="d-sm-none">{{ op.code }}</span>
        </v-btn>
      </v-col>
    </v-row>

    <v-card class="elevation-2" style="border-top: 4px solid #4caf50">
      <v-data-table
        :headers="computedHeaders"
        :items="rows"
        :loading="loading"
        item-key="id"
        :density="isMobile ? 'compact' : 'comfortable'"
        :items-per-page="20"
        class="attendance-table"
        style="background: linear-gradient(135deg, #f1f8e9 0%, #ffffff 100%)"
        striped="even"
      >
        <template #item.employee_name="{ item }">
          <span :class="isMobile ? 'mobile-employee-name' : ''">{{ item.employee_name }}</span>
        </template>

        <template #item.operation="{ item }">
          <v-select
            :model-value="opModel(item.id).get()"
            @update:model-value="(v) => { opModel(item.id).set(v); onOpChange(item); }"
            :items="isMobile ? mobileOperationItems : operationItems"
            item-title="name"
            item-value="id"
            density="compact"
            hide-details
            :style="isMobile ? 'max-width: auto' : 'max-width: 300px'"
            class="text-caption text-sm-body-2 align-end"
          />
        </template>

        <template #item.subops="{ item }">
          <div v-if="isCp(item)">
            <v-btn
              :size="'small'"
              color="teal"
              variant="tonal"
              @click="openCp(item)"
              class="text-caption my-2"
            >
              {{ isMobile ? 'sub-ops' : 'sub operations' }}
            </v-btn>
            <!-- <span v-if="cpBadge(item)" class="ml-2 text-caption text-medium-emphasis d-none d-sm-inline">
              {{ cpBadge(item) }}
            </span>
            <div v-if="cpBadge(item) && isMobile" class="text-caption text-medium-emphasis mt-1">
              {{ cpBadge(item) }}
            </div> -->
          </div>
          <div v-else class="text-disabled">—</div>
        </template>

        <template #item.value="{ item }">
            <template v-if="isCp(item)">
                <div class="text-caption text-sm-body-2 text-medium-emphasis">
                <span v-if="cpSummary(item)">{{ cpSummary(item) }}</span>
                <span v-else>{{ isMobile ? '—' : '—' }}</span>
                </div>
            </template>
            <template v-else>
                <v-text-field variant="underlined"
                :model-value="valueModel(item.id).get()"
                @update:model-value="(v) => { valueModel(item.id).set(Number(v)); onValueChange(item); }"
                @focus="(e: any) => e.target.select()"
                type="number"
                step="0.01"
                density="compact"
                :style="isMobile ? 'max-width: 60px; max-height: 30px' : 'max-width: 140px'"
                />
            </template>
        </template>

        <template #item.mark="{ item }">
          <v-checkbox
            :model-value="checkedModel(item.id).get()"
            @update:model-value="(v: boolean | null) => { checkedModel(item.id).set(!!v); onToggleMark(item, !!v); }"
            color="primary"
            density="compact"
            :style="isMobile ? '  max-width: 40px; max-height: 30px' : 'max-width: 60px; max-height: 40px'"
          />
        </template>
      </v-data-table>
    </v-card>

    <!-- CP Details -->
    <CpDetailsDialog
      v-if="cpDialog.show && cpDialog.employee"
      :show="cpDialog.show"
      :employee="cpDialog.employee"
      :work-date="workDate"
      :operation="currentOperationByRow(cpDialog.employee)"
      :subtypes="cpDialog.subtypes"
      :model-value="cpModel(cpDialog.employee.id)"
      @update:model-value="(v:any)=>setCpModel(cpDialog.employee!.id, v)"
      @close="onCpDialogClose"
    />

    <VoiceAttendanceOverlay
      v-model="voiceOpen"
      :rows="rows"
      :value-model="valueModel"
      :checked-model="checkedModel"
      :on-toggle-mark="onToggleMark"
      :update-attendance="updateAttendance"
      :ws-url="voiceWsUrl"
      @done="onVoiceDone"
    />
  </v-container>
</template>

<script setup lang="ts">
import CpDetailsDialog from '~/components/attendance/CpDetailsDialog.vue';
import VoiceAttendanceOverlay from '~/components/attendance/VoiceAttendanceOverlay.vue';
import { useDisplay } from 'vuetify';
import { useAttendanceFiltersStore } from '@/stores/salaryFilters';

definePageMeta({
  middleware: 'admin-auth',
  requiredPermissions: ['attendance_management'],
});

type Operation = { id: number; code: string; name: string; isActive: boolean };
type EmployeeRow = { id: number; fname: string; lname?: string; operations?: Operation[]; employee_name?: string };
type CpDetail = { subtype_id: number; quantity: number };
type RowState = {
  operation_id: number | null;
  value: number;
  checked: boolean;
  cp_details: CpDetail[];
  attendance_id?: number | null;
};
type OperationRate = {
  id: string;
  operation_id: number;
  rate_unit: string;
  rate_amount: string | number;
  effective_from: string;     
  effective_to?: string | null;
  isActive: boolean;
};

const { $axios } = useNuxtApp();
const alertStore = useAlertStore();
const loadingStore = useLoadingStore();
const attendanceFiltersStore = useAttendanceFiltersStore();
const { hasPermission } = useAuth();

const { mobile } = useDisplay();
const isMobile = computed(() => mobile.value);

const opHasSubtypes = reactive<Record<number, boolean>>({});
const opSubtypesMap = reactive<Record<number, any[]>>({});


const canEdit = computed(() => hasPermission('attendance_management', ['create', 'update']));
const voiceOpen = ref(false);
const voiceWsUrl = computed(() => {
  const config = useRuntimeConfig();
  return (config.public.asrWsUrl as string) || 'ws://localhost:8009/api/v1/ws/asr';
});

type VoiceDonePayload = { employeeId: number; value: number; checked: boolean };

async function onVoiceDone(payload: VoiceDonePayload[]) {
  if (!payload.length) return;

  for (const item of payload) {
    const emp = rows.value.find((r) => r.id === item.employeeId);
    if (!emp) continue;

    valueModel(emp.id).set(item.value);
    checkedModel(emp.id).set(!!item.checked);
  }
}

/** ---------- state ---------- */
const loading = ref(false);
const uiDate = computed({
  get: () => attendanceFiltersStore.selectedDate || new Date().toISOString().slice(0, 10),
  set: (value: string) => attendanceFiltersStore.setDate(value)
});
const workDate = computed(() => uiDate.value);

const operations = ref<Operation[]>([]);
const activeOpKey = computed({
  get: () => attendanceFiltersStore.selectedOperationKey || '',
  set: (value: string) => attendanceFiltersStore.setOperationKey(value)
});
const OTHER = { id: -1, code: 'other', name: 'Other (Unassigned)', isActive: true } as Operation;
const unitCache = reactive<Record<string, string>>({});

const rows = ref<EmployeeRow[]>([]);
const formState = reactive<Record<number, RowState>>({});

const computedHeaders = computed(() => {
  const base = [
    { title: 'Employee', key: 'employee_name', sortable: true },
    { title: 'Operation', key: 'operation' },
  ] as any[];

  if (showSubopsColumn.value) {
    base.push({ title: 'Sub-operations', key: 'subops' });
  }

  base.push({ title: `Value ${valueUnitLabel.value}`, key: 'value' });
  base.push({ title: 'Mark', key: 'mark', align: 'center' });
  return base;
});

/** ---------- helpers ---------- */
const opKey = (op: Operation) => (op.id === -1 ? 'other' : String(op.id));
const opsWithOther = computed<Operation[]>(() => [...operations.value, OTHER]);
const operationItems = computed(() => {
  // first option = null (day pay), then all real ops
  return [
    { id: null, name: DAY_PAY_LABEL },
    ...operations.value.map(o => ({ id: o.id, name: `${o.name} (${o.code})` })),
  ];
});

const mobileOperationItems = computed(() => {
  // first option = null (day pay), then all real ops
  return [
    { id: null, name: 'Day Pay' },
    ...operations.value.map(o => ({ id: o.id, name: o.code })),
  ];
});

async function ensureSubtypesLoaded(opId: number, forceRefresh: boolean = false) {
  if (!forceRefresh && opHasSubtypes[opId] !== undefined) {
    return; 
  }

  const r = await $axios.get(`/operation/${opId}`);
  const subs = r.data.subtypes || [];
  opSubtypesMap[opId] = subs;
  opHasSubtypes[opId] = subs.length > 0;
}


const showSubopsColumn = computed(() => {
  if (activeOpKey.value === 'other') {
    // if ANY row’s selected op has subtypes, show the column
    return rows.value.some(r => {
      const opId = ensureState(r.id).operation_id;
      if (opId == null) return false;
      return opHasSubtypes[opId] === true;
    });
  }

  const opId = Number(activeOpKey.value);
  if (Number.isNaN(opId)) return false;
  return opHasSubtypes[opId] === true;
});


const DAY_PAY_LABEL = 'No operation (day pay)';
const DAY_PAY_UNIT  = 'amount';     
const valueUnitLabel = ref<string>('');

function ensureState(id: number): RowState {
  if (!formState[id]) {
    formState[id] = { operation_id: null, value: 1, checked: false, cp_details: [], attendance_id: null };
  }
  return formState[id];
}

function clearAllState() {
  Object.keys(formState).forEach(k => delete (formState as any)[k]);
}

function currentOperationByRow(emp: EmployeeRow): Operation | null {
  const opId = ensureState(emp.id).operation_id;
  return operations.value.find(o => o.id === opId) || null;
}

// function isCp(emp: EmployeeRow): boolean {
//   const op = currentOperationByRow(emp);
//   return (op?.code || '').toLowerCase() === 'cp';
// }
function isCp(emp: EmployeeRow): boolean {
  const st = ensureState(emp.id);
  const opId = st.operation_id;
  if (opId == null) return false;
  return opHasSubtypes[opId] === true; // true means this op has subtypes
}

function cpBadge(emp: EmployeeRow): string {
  const items = ensureState(emp.id).cp_details;
  if (!items.length) return '';
  const qty = items.reduce((s, x) => s + (Number(x.quantity) || 0), 0);
  return `${items.length} subtype(s), total ${qty}`;
}

/** v-model accessors — no undefined errors */
const opModel = (id: number) => ({
  get: () => ensureState(id).operation_id,
  set: (v: number | null) => (ensureState(id).operation_id = v),
});
const valueModel = (id: number) => ({
  get: () => ensureState(id).value,
  set: (v: number) => (ensureState(id).value = Number(v) || 0),
});
const checkedModel = (id: number) => ({
  get: () => ensureState(id).checked,
  set: (v: boolean) => (ensureState(id).checked = v),
});
const cpModel = (id: number) => ensureState(id).cp_details;
const setCpModel = (id: number, v: CpDetail[]) => (ensureState(id).cp_details = v);

/** ---------- lifecycle ---------- */
onMounted(async () => {
  await loadOperations();
  const first = operations.value[0];
  const defaultOpKey = first ? opKey(first) : 'other';
  const defaultDate = new Date().toISOString().slice(0, 10);
  
  // Initialize store with defaults if not already set
  attendanceFiltersStore.initializeIfNeeded(defaultDate, defaultOpKey);
  
  // Load subtypes for the selected operation if it's not 'other'
  if (activeOpKey.value !== 'other') {
    const opId = Number(activeOpKey.value);
    if (!Number.isNaN(opId)) {
      await ensureSubtypesLoaded(opId);
    }
  }
  
  await loadForActive();
  await refreshValueHeaderUnit();
});

watch([activeOpKey, workDate, rows], async () => {
  await refreshValueHeaderUnit();
}, { deep: false });

async function refreshValueHeaderUnit() {
  // specific operation tab
  if (activeOpKey.value !== 'other') {
    const opId = Number(activeOpKey.value);
    const unit = await resolveUnitFor(opId, workDate.value);
    valueUnitLabel.value = unit && unit !== '—' ? `(${unit})` : '';
    return;
  }

  // "Other" tab — rows can have different selections
  const opIds = new Set<number | null>();
  for (const r of rows.value) opIds.add(ensureState(r.id).operation_id ?? null);

  if (opIds.size === 1) {
    const only = [...opIds][0] ?? null;
    const unit = await resolveUnitFor(only, workDate.value);
    valueUnitLabel.value = unit && unit !== '—' ? `(${unit})` : '';
  } else {
    valueUnitLabel.value = '(varies)';
  }
}

/** ---------- loaders ---------- */

async function loadOperations() {
  try {
    loadingStore.start();
    const r = await $axios.get('/operation/all?skip=0&limit=1000');
    operations.value = (r.data || []) as Operation[];
  } catch (err: any) {
    if(err.response?.status === 404){
      alertStore.showInfoAlert('No operations added yet. Please add operations first');
    }
    else {
      alertStore.showErrorAlert('Failed to load operations');
    }
  } finally {
    loadingStore.stop();
  }
}


async function loadForActive() {
  loading.value = true;
  try {
    loadingStore.start();

    // 1) Fetch all employees 
    const empRes = await $axios.get('/employee/all?skip=0&isActive=true&limit=100000');
    const allEmployees = (empRes.data || []) as EmployeeRow[];

    // 2) Fetch all attendance for the selected date
    const url = new URL('/attendance/all', 'http://dummy');
    url.searchParams.set('start_date', workDate.value);
    url.searchParams.set('end_date', workDate.value);
    const qs = url.search.replace(/^\?/, '');
    let attRows: Array<{
      id: number;
      employee_id: number;
      operation_id: number | null;
      work_date: string;
      value: number;
      rate_id: string | null;
      details: Array<{ id:number; attendance_id:number; subtype_id:number; quantity:number; rate_id?:string | null }>;
    }> = [];
    try {
      const ares = await $axios.get(`/attendance/all?${qs}`);
      attRows = ares.data || [];
    } catch {
      attRows = []; // 404 means none
    }

    // 3) Index attendance by employee for quick lookup (only one per day expected)
    const attByEmp = new Map<number, (typeof attRows)[number]>();
    for (const a of attRows) attByEmp.set(a.employee_id, a);

    // 4) Build the rows for the active tab
    const activeIsOther = activeOpKey.value === 'other';
    const activeOpId = activeIsOther ? null : Number(activeOpKey.value);

    const selected: EmployeeRow[] = [];
    for (const e of allEmployees) {
      const assignedOpIds = (e.operations || []).map(o => o.id);
      const todayAtt = attByEmp.get(e.id); // attendance for this date (any op)

      if (activeIsOther) {
        const hasNullOpAtt = !!todayAtt && todayAtt.operation_id == null;
        const isUnassigned = assignedOpIds.length === 0;
        const hasAnyAtt = !!todayAtt;

        if (hasNullOpAtt || (isUnassigned && !hasAnyAtt)) {
          selected.push({
            ...e,
            employee_name: `${e.fname} ${e.lname || ''}`.trim()
          });
          const st = ensureState(e.id);

          if (hasNullOpAtt) {
            st.operation_id = null;
            st.checked = true;
            st.attendance_id = todayAtt!.id;
            st.value = Number(todayAtt!.value) || 0;
            st.cp_details = []; // day pay has no CP details
          } else {
            st.operation_id = null; // default to day pay for unassigned
            st.checked = false;
            st.attendance_id = null;
            st.cp_details = [];
          }
        }
      } else {
        const hasAttForThisOp = todayAtt?.operation_id === activeOpId;
        const assignedHere = assignedOpIds.includes(activeOpId!);

        // Show if:
        // - has attendance for this op today (always show), OR
        // - assigned to this op and has no attendance yet
        if (hasAttForThisOp || (assignedHere && !todayAtt)) {
          selected.push({
            ...e,
            employee_name: `${e.fname} ${e.lname || ''}`.trim()
          });

          const st = ensureState(e.id);
          if (hasAttForThisOp) {
            // hydrate from attendance
            st.operation_id = todayAtt!.operation_id;
            st.checked = true;
            st.attendance_id = todayAtt!.id;
            st.cp_details = (todayAtt!.details || []).map(d => ({
              subtype_id: d.subtype_id,
              quantity: Number(d.quantity) || 0,
            }));
            st.value = Number(todayAtt!.value) || 1;
          } else {
            // no attendance: default to this op
            st.operation_id = activeOpId!;
            st.checked = false;
            st.attendance_id = null;
            st.cp_details = [];
            // If operation code is 't', set default value to 0
            const op = operations.value.find(o => o.id === activeOpId);
            st.value = op?.code === 't' ? 0 : 1;
          }
        }
      }
    }

    rows.value = selected;
  } finally {
    loadingStore.stop();
    loading.value = false;
  }
}


/** ---------- UI actions ---------- */
function selectOperation(op: Operation) {
  activeOpKey.value = opKey(op);

  if (op.id !== -1) {
    // fire & forget – when it finishes, showSubopsColumn will react
    ensureSubtypesLoaded(op.id);
  }
  loadForActive();
}

function cpSummary(emp: EmployeeRow): string {
  const items = cpModel(emp.id);
  if (!items || !items.length) return '';
  
  // Get the operation ID for this employee to look up subtypes
  const opId = ensureState(emp.id).operation_id;
  if (opId == null) return '';
  
  // Get subtypes from opSubtypesMap instead of cpDialog
  const subtypes = opSubtypesMap[opId] || [];
  
  // e.g., "cpsw: 95, cpob: 400, cpib: 6800"
  return items
    .map(d => {
      const st = subtypes.find((x: any) => x.id === d.subtype_id);
      // fallback to id if code not present
      const code = st?.code ?? `sub-${d.subtype_id}`;
      return `${code}: ${Number(d.quantity) || 0}`;
    })
    .join(', ');
}


function inRange(rate: OperationRate, on: string) {
  const from = (rate.effective_from || '').slice(0, 10);
  const to = rate.effective_to ? rate.effective_to.slice(0, 10) : null;
  return from <= on && (to === null || on <= to);
}


async function resolveUnitFor(opId: number | null, dateStr: string): Promise<string> {
  if (opId == null) return DAY_PAY_UNIT;

  const key = `${opId}|${dateStr}`;
  if (unitCache[key]) return unitCache[key];

  try {
    //  use the operation-rate listing endpoint
    const r = await $axios.get(`/operation-rate/all/?operation_id=${opId}`);
    const rates: OperationRate[] = r.data || [];

    const on = dateStr.slice(0, 10);
    // pick the first rate effective on that date; prefer active if multiple
    const candidates = rates.filter(rt => inRange(rt, on));
    const chosen = candidates.find(c => c.isActive) || candidates[0];

    unitCache[key] = chosen?.rate_unit || '—';
    return unitCache[key];
  } catch {
    unitCache[key] = '—';
    return unitCache[key];
  }
}

function onDateChange() {
    clearAllState();
    loadForActive().then(refreshValueHeaderUnit);
}

async function onOpChange(emp: EmployeeRow) {
  const st = ensureState(emp.id);
  const opId = st.operation_id;

  if (opId != null) {
    // start loading subtypes for this op
    await ensureSubtypesLoaded(opId);

    // if we *already* know op has no subtypes, clear details
    if (opHasSubtypes[opId] === false) {
      setCpModel(emp.id, []);
    }

    // If operation code is 't', set default value to 0
    const op = operations.value.find(o => o.id === opId);
    if (op?.code === 't' && st.value === 1) {
      st.value = 0;
    }
  } else {
    // day pay / null op → no sub-details
    setCpModel(emp.id, []);
    st.value = 1; // Reset to default for day pay
  }

  // Update attendance if already marked
  await updateAttendance(emp);
}

async function onValueChange(emp: EmployeeRow) {
  // Update attendance if already marked
  await updateAttendance(emp);
}

const cpDialog = reactive<{ show: boolean; employee: EmployeeRow | null; subtypes: any[] }>({
  show: false,
  employee: null,
  subtypes: [],
});

async function openCp(emp: EmployeeRow) {
  const op = currentOperationByRow(emp);
  if (!op) return;

  try {
    // Force refresh to get latest display_order
    await ensureSubtypesLoaded(op.id, true);

    cpDialog.employee = emp;
    cpDialog.subtypes = opSubtypesMap[op.id] || [];
    cpDialog.show = true;
  } catch {
    alertStore.showErrorAlert('Failed to load subtypes');
  }
}

async function onCpDialogClose(applied?: boolean) {
  const emp = cpDialog.employee;
  cpDialog.show = false;
  
  // Only update attendance if changes were applied
  if (emp && applied) {
    await updateAttendance(emp);
  }
}

/** ---------- UPDATE existing attendance ---------- */
async function updateAttendance(emp: EmployeeRow) {
  const st = ensureState(emp.id);
  
  // Only update if attendance is marked (checked) and has an attendance_id
  if (!st.checked || !st.attendance_id) return;

  try {
    loadingStore.start();

    let opId = st.operation_id;
    const value = Number(st.value) || 1;

    if (!opId) {
      opId = null;
    }

    const payload: any = {
      employee_id: emp.id,
      operation_id: opId,
      work_date: workDate.value,
      value: value,
    };

    // Update the attendance record
    await $axios.put(`/attendance/${st.attendance_id}`, payload);

    // Always delete existing details first for clean state
    // This ensures that when switching from CP to non-CP operation, old details are removed
    try {
      const deleteUrl = `/attendance/${st.attendance_id}/details`;
      await $axios.delete(deleteUrl);
    } catch (err: any) {
      // Only ignore 404 (no details exist), other errors might be real issues
      if (err.response?.status !== 404) {
        console.error('Error deleting attendance details:', err.response?.data || err.message);
      }
    }

    // Only add new details if operation has subtypes (isCp)
    if (isCp(emp)) {
      const details = (st.cp_details || [])
        .filter(d => Number(d.quantity) > 0)
        .map(d => ({ subtype_id: d.subtype_id, quantity: Number(d.quantity) }));
      
      if (details.length > 0) {
        await $axios.post(`/attendance/${st.attendance_id}/details`, details);
      }
    } else {
      // Clear local CP details state when operation doesn't have subtypes
      st.cp_details = [];
    }

    alertStore.showSuccessAlert('Attendance updated', '', 2000);
  } catch (e: any) {
    console.error('Update attendance error:', e);
    alertStore.showErrorAlert('Update failed', e?.response?.data?.detail || 'Please try again');
  } finally {
    loadingStore.stop();
  }
}


/** ---------- SAVE (checkbox) ---------- */
async function onToggleMark(emp: EmployeeRow, checked: boolean) {
  if (!checked) {
    // delete attendance record by attendance id
    const st = ensureState(emp.id);
    const attId = st.attendance_id;

    if (!attId) {
      st.checked = false;
      st.cp_details = [];
      return;
    }

    try {
      loadingStore.start();
      await $axios.delete(`/attendance/${attId}`);
      // Success: clear local state
      st.checked = false;
      st.attendance_id = null;
      st.cp_details = [];
      alertStore.showSuccessAlert('Attendance removed', '', 2000);
    } catch (e:any) {
      // Rollback checkbox since deletion failed
      st.checked = true;
      alertStore.showErrorAlert('Failed to delete attendance', e?.response?.data?.detail || 'Please try again');
    } finally {
      loadingStore.stop();
    }
    return;
  }

  try {
    loadingStore.start();

    const st = ensureState(emp.id);
    let opId = st.operation_id;
    const value = Number(st.value) || 1;

    if (!opId) {
      opId = null;
    }

    const payload: any = {
      employee_id: emp.id,
      operation_id: opId,
      work_date: workDate.value,
      value: value,
      // rate_id omitted -> backend resolves/keeps null
    };

    const created = await $axios.post('/attendance/', payload);
    const attendance = created.data;
    ensureState(emp.id).attendance_id = attendance.id;

    // CP details if any
    if (isCp(emp)) {
      const details = (st.cp_details || [])
        .filter(d => Number(d.quantity) > 0)
        .map(d => ({ subtype_id: d.subtype_id, quantity: Number(d.quantity) }));
      if (details.length) {
        await $axios.post(`/attendance/${attendance.id}/details`, details );
      }
    }

    alertStore.showSuccessAlert('Attendance saved', '', 2500);
  } catch (e: any) {
    ensureState(emp.id).checked = false;
    alertStore.showErrorAlert('Save failed', e?.response?.data?.detail || 'Please try again');
  } finally {
    loadingStore.stop();
  }
}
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
  padding: 4px 4px !important;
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

:deep(.v-text-field .v-field__outline) {
  display: none !important;
}

:deep(.v-text-field input) {
  height: 21px !important;
  line-height: 21px !important;
  padding: 0px 4px !important;
}

/* Reduce checkbox height to match row height */
:deep(.v-checkbox) {
  height: 27px !important;
}

:deep(.v-checkbox .v-selection-control) {
  min-height: 27px !important;
  height: 27px !important;
}

:deep(.v-checkbox .v-selection-control__wrapper) {
  height: 27px !important;
}

:deep(.v-checkbox .v-selection-control__input) {
  height: 27px !important;
  width: 27px !important;
}

:deep(.v-checkbox .v-icon) {
  font-size: 27px !important;
  height: 27px !important;
  width: 27px !important;
}


/* Hide checkbox messages container */
:deep(.v-checkbox .v-messages) {
  display: none !important;
}

:deep(.v-input__details) {
  display: none !important;
}

/* Mobile-specific adjustments */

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
}

/* Compact table spacing for mobile */
.attendance-table {
  overflow-x: auto;
}

@media (max-width: 600px) {
  .attendance-table :deep(.v-table__wrapper) {
    overflow-x: auto;
  }
  
  .attendance-table :deep(table) {
    min-width: 100%;
  }
  
  :deep(.v-data-table-header) {
    white-space: nowrap;
  }
}
</style>
