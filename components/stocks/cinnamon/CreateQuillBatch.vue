<template>
  <v-dialog :model-value="show" max-width="520" @update:model-value="$emit('close')">
    <v-card>
      <v-card-title class="text-h6">{{ editData ? 'Edit' : 'Cinnamon Quills FG' }}</v-card-title>
      <v-card-text>
        <v-form ref="formRef" @submit.prevent="submit">
            <v-text-field
                v-model="form.date"
                type="date"
                label="Date"
                :disabled="saving || !!editData"
                required
            />
            <v-text-field 
                label="Batch Number" 
                v-model="form.batch_number" 
            />
            <v-text-field 
                label="Lot Number" 
                v-model="form.lot_number" 
            />
            <v-text-field 
                label="Moisture (%)" 
                v-model="form.moisture_pct" 
                type="number" 
            />
            <v-textarea
              v-model="form.location"
              label="Location"
              rows="2"
              auto-grow
              :disabled="saving"
            />
            <v-text-field
              v-model.number="form.output_weight"
              type="number"
              min="0"
              step="0.01"
              label="Factory out Weight"
              prepend-inner-icon="mdi-weight-kilogram"
              :disabled="saving"
              required
            />
        </v-form>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="$emit('close')" :disabled="saving">Cancel</v-btn>
        <v-btn color="primary" :loading="saving" @click="submit">
          {{ editData ? 'Update' : 'Create' }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">

const { $axios } = useNuxtApp()
const alertStore = useAlertStore()
const loadingStore = useLoadingStore()
const saving = ref(false)
const formRef = ref()
const todayISO = () => new Date().toISOString().slice(0, 10)

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'created'): void
}>()

// stats


const form = reactive({
   date: todayISO(), 
   lot_number: null as string | null,
   batch_number: null as string | null,
   moisture_pct: null as number | null,
   location: null as string | null,
   output_weight: null as number | null,
})
const props = defineProps<{
  show: boolean
  editData?: any
}>()

// Populate form when editing
watch(() => props.editData, (data) => {
  if (data) {
    form.date = data.date || todayISO()
    form.lot_number = data.lot_number || null
    form.batch_number = data.batch_number || null
    form.moisture_pct = data.moisture_pct ?? null
    form.location = data.location || null
    form.output_weight = data.output_weight ?? null
  }
}, { immediate: true })

// form submissions
const validate = () => {
  if (form.output_weight == null || form.output_weight <= 0) return 'Weight must be validated value'
  if (!form.date) return 'Factory in date is required'
  return null
}

const submit = async () => {
    // For create, validate required fields; for edit, we'll validate only changed ones
    const isEdit = !!props.editData

    if (!isEdit) {
      const err = validate()
      if (err) {
        alertStore.showErrorAlert(err)
        return
      }
    }

    try {
    saving.value = true
    loadingStore.start()

    if (isEdit) {
      // Build payload with only changed fields
      const payload: any = {}

      if ((form.lot_number || null) !== (props.editData.lot_number || null)) {
        payload.lot_number = form.lot_number || null
      }
      if ((form.batch_number || null) !== (props.editData.batch_number || null)) {
        payload.batch_number = form.batch_number || null
      }
      if (Number(form.moisture_pct ?? 0) !== Number(props.editData.moisture_pct ?? 0)) {
        payload.moisture_pct = Number(form.moisture_pct ?? 0)
      }
      if ((form.location || null) !== (props.editData.location || null)) {
        payload.location = form.location || null
      }
      if (Number(form.output_weight ?? 0) !== Number(props.editData.output_weight ?? 0)) {
        payload.output_weight = Number(form.output_weight ?? 0)
      }

      if (Object.keys(payload).length === 0) {
        alertStore.showErrorAlert('No changes to save')
        saving.value = false
        loadingStore.stop()
        return
      }

      await $axios.put(`/cinnamon/quill-batches/${props.editData.id}`, payload)
      alertStore.showSuccessAlert('Record updated')
    } else {
      // Create path
      await $axios.post('/cinnamon/quill-batches/', {
          date: form.date,
          lot_number: form.lot_number,
          batch_number: form.batch_number,
          moisture_pct: Number(form.moisture_pct ?? 0),
          location: form.location || null,
          output_weight: Number(form.output_weight),
      })
      alertStore.showSuccessAlert('Record created')
    }

    emit('created')
  } catch (e: any) {
    const action = props.editData ? 'update' : 'create'
    alertStore.showErrorAlert(`Failed to ${action} record: ` + (e?.message || 'Error'))
  } finally {
    saving.value = false
    loadingStore.stop()
  }
}
</script>
