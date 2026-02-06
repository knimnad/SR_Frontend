<template>
  <v-dialog :model-value="show" max-width="520" @update:model-value="$emit('close')">
    <v-card>
      <v-card-title class="text-h6">{{ editData ? 'Edit' : 'Stock Raw' }} - Factory Processing Record</v-card-title>
      <v-card-text>
        <v-form ref="formRef" @submit.prevent="submit">
            <v-text-field
                v-model="form.date"
                type="date"
                label="Factory Processing Date"
                :disabled="saving || !!editData"
                required
            />
            <v-text-field
              v-model.number="form.sent_weight"
              type="number"
              min="0"
              step="0.01"
              label="Factory in Weight"
              prepend-inner-icon="mdi-weight-kilogram"
              :disabled="saving"
              required
            />

            <!-- for now temporarily commented (no need location for only uruwal project -->
            <!-- <v-textarea
              v-model="form.from_location"
              label="Location"
              rows="2"
              auto-grow
              :disabled="saving"
            /> -->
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
   from_location: null as string | null,
   sent_weight: null as number | null,
})
const props = defineProps<{
  show: boolean
  editData?: any
}>()

// Populate form when editing
watch(() => props.editData, (data) => {
  if (data) {
    form.date = data.date || todayISO()
    form.from_location = data.from_location || null
    form.sent_weight = data.sent_weight || null
  }
}, { immediate: true })

// form submissions
const validate = () => {
  if (form.sent_weight == null || form.sent_weight <= 0) return 'Weight must be validated value'
  if (!form.date) return 'Factory in date is required'
  return null
}

const submit = async () => {
    const err = validate()

    if(err) {
        alertStore.showErrorAlert(err)
        return
    }

    try {
    saving.value = true
    loadingStore.start()
    
    if (props.editData) {
      // For updates: build payload with only changed fields
      const payload: any = {}
      
      // Always compare as numbers
      if (Number(form.sent_weight) !== Number(props.editData.sent_weight)) {
        payload.sent_weight = Number(form.sent_weight)
      }

      // Only send request if there are actual changes
      if (Object.keys(payload).length === 0) {
        alertStore.showErrorAlert('No changes to save')
        saving.value = false
        loadingStore.stop()
        return
      }

      console.log('PUT payload:', payload)
      await $axios.put(`/cinnamon/raw-in-to-factory/${props.editData.id}`, payload)
      alertStore.showSuccessAlert('Record updated')
    } else {
      // For create: send all fields
      const payload = {
        sent_weight: Number(form.sent_weight),
        date: form.date,
        from_location: form.from_location || null,
      }
      await $axios.post('/cinnamon/raw-in-to-factory/', payload)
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
