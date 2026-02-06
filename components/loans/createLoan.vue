<template>
  <v-dialog :model-value="show" max-width="520" @update:model-value="$emit('close')">
    <v-card>
      <v-card-title class="text-h6">Create Loan</v-card-title>
      <v-card-text>
        <v-form ref="formRef" @submit.prevent="submit">
          <v-select
            v-model="form.employee_id"
            :items="employees"
            item-title="label"
            item-value="id"
            label="Employee"
            :disabled="saving"
            required
          />
          <v-text-field
            v-model.number="form.loan_amount"
            type="number"
            min="0"
            step="0.01"
            label="Loan Amount"
            prepend-inner-icon="mdi-cash"
            :disabled="saving"
            required
          />
          <v-text-field
            v-model.number="form.weekly_installment"
            type="number"
            min="0"
            step="0.01"
            label="Weekly Installment"
            prepend-inner-icon="mdi-calendar-week"
            :disabled="saving"
            required
          />
          <v-text-field
            v-model="form.start_date"
            type="date"
            label="Start Date"
            :disabled="saving"
            required
          />
          <v-textarea
            v-model="form.notes"
            label="Notes"
            rows="2"
            auto-grow
            :disabled="saving"
          />
        </v-form>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="$emit('close')" :disabled="saving">Cancel</v-btn>
        <v-btn color="primary" :loading="saving" @click="submit">
          Create
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
const props = defineProps<{
  show: boolean
  employees: { id: number; label: string }[]
}>()
const emit = defineEmits<{
  (e: 'close'): void
  (e: 'created'): void
}>()

const { $axios } = useNuxtApp()
const loadingStore = useLoadingStore()
const alertStore = useAlertStore()

const saving = ref(false)
const formRef = ref()

const todayISO = () => new Date().toISOString().slice(0, 10)

const form = reactive({
  employee_id: null as number | null,
  loan_amount: null as number | null,
  weekly_installment: null as number | null,
  start_date: todayISO(),
  notes: '' as string,
})

const validate = () => {
  if (!form.employee_id) return 'Employee is required'
  if (form.loan_amount == null || form.loan_amount < 0) return 'Loan amount must be ≥ 0'
  if (form.weekly_installment == null || form.weekly_installment < 0) return 'Weekly installment must be ≥ 0'
  if (!form.start_date) return 'Start date is required'
  return null
}

const submit = async () => {
  const err = validate()
  if (err) {
    alertStore.showErrorAlert(err)
    return
  }
  try {
    saving.value = true
    loadingStore.start()
    await $axios.post('/employee-loans/', {
      employee_id: form.employee_id,
      loan_amount: Number(form.loan_amount),
      start_date: form.start_date,
      weekly_installment: Number(form.weekly_installment),
      notes: form.notes || null,
      // remaining_balance omitted -> backend defaults to loan_amount
    })
    alertStore.showSuccessAlert('Loan created')
    emit('created')
  } catch (e: any) {
    alertStore.showErrorAlert('Failed to create loan: ' + (e?.message || 'Error'))
  } finally {
    saving.value = false
    loadingStore.stop()
  }
}
</script>
