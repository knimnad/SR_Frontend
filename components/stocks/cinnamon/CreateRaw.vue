<template>
  <v-dialog :model-value="show" max-width="520" @update:model-value="$emit('close')">
    <v-card>
      <v-card-title class="text-h6">{{ editData ? 'Edit' : 'Stock Raw' }} - Cinnamon Record</v-card-title>
      <v-card-text>
        <v-form ref="formRef" @submit.prevent="submit">
            <v-text-field
                v-model="form.date"
                type="date"
                label="Harvested Date"
                :disabled="saving || !!editData"
                required
            />
            <v-text-field
              v-model.number="form.harvested_weight"
              type="number"
              min="0"
              step="0.01"
              label="Harvested Weight"
              prepend-inner-icon="mdi-weight-kilogram"
              :disabled="saving"
              required
            />
            <v-textarea
              v-model="form.location"
              label="Location"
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
   location: null as string | null,
   harvested_weight: null as number | null,
})
const props = defineProps<{
  show: boolean
  editData?: any
}>()

// Populate form when editing
watch(() => props.editData, (data) => {
  if (data) {
    form.date = data.date || todayISO()
    form.location = data.location || null
    form.harvested_weight = data.harvested_weight || null
  }
}, { immediate: true })

// form submissions
const validate = () => {
  if (form.harvested_weight == null || form.harvested_weight <= 0) return 'Weight must be validated value'
  if (!form.date) return 'Harvested date is required'
  if (!form.location) return 'Harvested location is required'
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
      
      if (Number(form.harvested_weight) !== Number(props.editData.harvested_weight)) {
        payload.harvested_weight = Number(form.harvested_weight)
      }
      
      // Only include location if it's actually different (accounting for null/undefined)
      const oldLocation = props.editData.location || null
      const newLocation = form.location || null
      if (oldLocation !== newLocation) {
        payload.location = newLocation
      }

      // Only send request if there are actual changes
      if (Object.keys(payload).length === 0) {
        alertStore.showErrorAlert('No changes to save')
        saving.value = false
        loadingStore.stop()
        return
      }

      await $axios.put(`/cinnamon/harvesting/${props.editData.id}`, payload)
      alertStore.showSuccessAlert('Record updated')
    } else {
      // For create: send all fields
      const payload = {
        harvested_weight: Number(form.harvested_weight),
        date: form.date,
        location: form.location || null,
      }
      await $axios.post('/cinnamon/harvesting/', payload)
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
