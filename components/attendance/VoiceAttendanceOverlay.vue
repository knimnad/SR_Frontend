<template>
  <v-dialog v-model="open" fullscreen transition="dialog-bottom-transition">
    <v-card class="voice-wrap">
      <div class="voice-header">
        <div class="d-flex align-center justify-space-between px-4 pt-4">
          <div class="text-h6 font-weight-black text-white">Voice Attendance</div>

          <v-btn icon variant="text" @click="closeDone">
            <v-icon color="white">mdi-close</v-icon>
          </v-btn>
        </div>

        <div class="px-4 pt-3 pb-2">
          <div class="livebar">
            <div class="live-label">Live</div>
            <div class="live-text">
              {{ liveText || (listening ? 'Listening...' : 'Tap mic to start') }}
            </div>
          </div>

          <div v-if="feedback" class="mt-2 feedback" :class="feedbackOk ? 'ok' : 'bad'">
            {{ feedback }}
          </div>
        </div>

        <div class="px-4 pb-4 d-flex align-center ga-3">
          <v-btn
            class="mic-btn"
            size="large"
            :color="listening ? 'red' : 'white'"
            variant="flat"
            :loading="starting"
            @click="toggleMic"
          >
            <v-icon :color="listening ? 'white' : '#2B2B2B'">
              {{ listening ? 'mdi-stop' : 'mdi-microphone' }}
            </v-icon>
            <span class="ml-2" :style="{ color: listening ? 'white' : '#2B2B2B', fontWeight: 900 }">
              {{ listening ? 'Stop Mic' : 'Start Mic' }}
            </span>
          </v-btn>

          <v-spacer />

          <v-btn class="done-btn" color="white" variant="flat" @click="closeDone">
            <v-icon color="#2B2B2B">mdi-check</v-icon>
            <span class="ml-2" style="color:#2B2B2B;font-weight:900">Done</span>
          </v-btn>
        </div>
      </div>

      <v-card-text class="pt-5">
        <div class="d-flex align-center justify-space-between mb-2">
          <div class="text-subtitle-1 font-weight-black">
            Instant IDs (Say: "index &lt;id&gt; value &lt;amount&gt;")
          </div>

          <div class="d-flex align-center ga-2">
            <span class="text-caption text-medium-emphasis">Auto save</span>
            <v-switch v-model="autoSave" density="compact" hide-details />
          </div>
        </div>

        <v-table density="comfortable" class="voice-table">
          <thead>
            <tr>
              <th style="width: 110px;">ID</th>
              <th>Employee</th>
              <th style="width: 180px;">Value</th>
              <th style="width: 110px; text-align:center;">Tick</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="row in voiceRows" :key="row.instantId">
              <td>
                <v-chip color="teal" variant="flat" size="small" class="font-weight-black">
                  {{ row.instantId }}
                </v-chip>
              </td>

              <td class="font-weight-medium">
                {{ row.employee_name }}
              </td>

              <td>
                <v-text-field
                  variant="underlined"
                  density="compact"
                  hide-details
                  readonly
                  :model-value="row.value ?? ''"
                  placeholder="-"
                />
              </td>

              <td style="text-align:center;">
                <v-checkbox
                  density="compact"
                  hide-details
                  color="primary"
                  :model-value="row.checked"
                  @update:model-value="(v:any)=>toggleRow(row.instantId, !!v)"
                />
              </td>
            </tr>
          </tbody>
        </v-table>

        <div class="text-caption text-medium-emphasis mt-3">
          When a correct pair is detected: value is filled and tick is enabled automatically.
        </div>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

type EmployeeRow = { id: number; employee_name?: string; fname?: string; lname?: string }

const props = defineProps<{
  modelValue: boolean
  rows: EmployeeRow[]
  valueModel: (id: number) => { get: () => number; set: (v: number) => void }
  checkedModel: (id: number) => { get: () => boolean; set: (v: boolean) => void }
  onToggleMark: (emp: any, checked: boolean) => Promise<void>
  updateAttendance: (emp: any) => Promise<void>
  wsUrl?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'done', payload: { employeeId: number; value: number; checked: boolean }[]): void
}>()

const open = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v),
})

type VoiceRow = {
  instantId: number
  employee_id: number
  employee_name: string
  value: number | null
  checked: boolean
}

const voiceRows = ref<VoiceRow[]>([])

watch(
  () => open.value,
  (v) => {
    if (!v) return
    voiceRows.value = props.rows.map((r, idx) => ({
      instantId: idx + 1,
      employee_id: r.id,
      employee_name: r.employee_name || `${r.fname || ''} ${r.lname || ''}`.trim() || `Employee ${r.id}`,
      value: null,
      checked: false,
    }))
    liveText.value = ''
    feedback.value = ''
    feedbackOk.value = false
  }
)

function findByInstantId(instantId: number) {
  return voiceRows.value.find((x) => x.instantId === instantId) || null
}

function findEmpByInstantId(instantId: number) {
  const vr = findByInstantId(instantId)
  if (!vr) return null
  return props.rows.find((r) => r.id === vr.employee_id) || null
}

const liveText = ref('')
const feedback = ref('')
const feedbackOk = ref(false)
const listening = ref(false)
const starting = ref(false)
const autoSave = ref(true)

async function toggleRow(instantId: number, checked: boolean) {
  const vr = findByInstantId(instantId)
  if (!vr) return
  vr.checked = checked

  if (!autoSave.value) return

  const emp = findEmpByInstantId(instantId)
  if (!emp) return

  const wasChecked = props.checkedModel(emp.id).get()
  props.checkedModel(emp.id).set(checked)

  if (!checked) {
    if (wasChecked) {
      await props.onToggleMark(emp, false)
    }
    return
  }

  if (wasChecked) {
    await props.updateAttendance(emp)
  } else {
    await props.onToggleMark(emp, true)
  }
}

let ws: WebSocket | null = null
let stream: MediaStream | null = null
let audioCtx: AudioContext | null = null
let processor: ScriptProcessorNode | null = null
let targetSampleRate = 16000

const config = useRuntimeConfig()
const ASR_WS_URL = props.wsUrl || (config.public.asrWsUrl as string) || 'ws://localhost:8009/api/v1/ws/asr'

function downsampleToPCM16(
  inputBuffer: Float32Array | null | undefined,
  inputSampleRate: number,
  outRate: number
) {
  if (!inputBuffer || !inputBuffer.length || !outRate || !inputSampleRate) {
    return new Int16Array(0)
  }

  const ratio = inputSampleRate / outRate
  const newLen = Math.round(inputBuffer.length / ratio)
  const out = new Int16Array(newLen)

  let offset = 0
  for (let i = 0; i < newLen; i++) {
    const nextOffset = Math.round((i + 1) * ratio)
    let sum = 0
    let count = 0
    for (let j = offset; j < nextOffset && j < inputBuffer.length; j++) {
      const sample = inputBuffer[j] ?? 0
      sum += sample
      count++
    }
    const avg = count ? sum / count : 0
    const s = Math.max(-1, Math.min(1, avg))
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff
    offset = nextOffset
  }
  return out
}

function connectWS() {
  return new Promise<void>((resolve, reject) => {
    ws = new WebSocket(ASR_WS_URL)
    ws.binaryType = 'arraybuffer'

    ws.onopen = () => resolve()
    ws.onerror = () => reject(new Error('WebSocket connect failed'))

    ws.onmessage = async (ev) => {
      let data: any
      try {
        data = JSON.parse(ev.data)
      } catch {
        return
      }

      if (data.type === 'ready' && Number(data.sample_rate)) {
        targetSampleRate = Number(data.sample_rate)
      }

      if (data.type === 'partial' || data.type === 'final') {
        liveText.value = data.text || ''
      }

      if (data.type === 'pair') {
        const instantId = Number(data.id)
        const value = Number(data.value)

        const vr = findByInstantId(instantId)
        if (!vr) {
          feedback.value = `Invalid index: ${instantId} (not in list)`
          feedbackOk.value = false
          return
        }

        vr.value = value
        vr.checked = true

        if (autoSave.value) {
          const emp = findEmpByInstantId(instantId)
          if (emp) {
            const wasChecked = props.checkedModel(emp.id).get()
            props.valueModel(emp.id).set(value)

            if (!wasChecked) {
              props.checkedModel(emp.id).set(true)
              await props.onToggleMark(emp, true)
            } else {
              await props.updateAttendance(emp)
            }
          }
        }

        feedback.value = data.raw_text || `Saved: Index ${instantId} = ${value}`
        feedbackOk.value = true
      }

      if (data.type === 'error') {
        feedback.value = data.message || 'ASR error'
        feedbackOk.value = false
      }
    }
  })
}

async function startAudio() {
  stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  audioCtx = new AudioContext()
  const source = audioCtx.createMediaStreamSource(stream)

  processor = audioCtx.createScriptProcessor(4096, 1, 1)
  processor.onaudioprocess = (e) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return
    const input = e.inputBuffer?.getChannelData?.(0)
    const pcm16 = downsampleToPCM16(input, audioCtx?.sampleRate || 0, targetSampleRate)
    if (!pcm16.length) return
    ws.send(pcm16.buffer)
  }

  source.connect(processor)
  processor.connect(audioCtx.destination)
}

async function stopAudio() {
  try {
    processor?.disconnect()
  } catch {}
  processor = null
  try {
    await audioCtx?.close()
  } catch {}
  audioCtx = null
  try {
    stream?.getTracks().forEach((t) => t.stop())
  } catch {}
  stream = null
}

async function start() {
  starting.value = true
  feedback.value = ''
  feedbackOk.value = false
  liveText.value = ''

  try {
    await connectWS()
    await startAudio()
    listening.value = true
  } catch (e: any) {
    feedback.value = e?.message || 'Failed to start'
    feedbackOk.value = false
    await stop()
  } finally {
    starting.value = false
  }
}

async function stop() {
  listening.value = false
  await stopAudio()
  try {
    ws?.close()
  } catch {}
  ws = null
}

async function toggleMic() {
  if (listening.value) await stop()
  else await start()
}

async function closeDone() {
  await stop()

  const payload = voiceRows.value
    .filter((r) => r.value != null)
    .map((r) => ({
      employeeId: r.employee_id,
      value: Number(r.value),
      checked: !!r.checked,
    }))

  emit('done', payload)
  open.value = false
}

watch(
  () => open.value,
  async (v) => {
    if (!v) await stop()
  }
)
</script>

<style scoped>
.voice-wrap {
  background: #f3f5f7;
}
.voice-header {
  background: linear-gradient(180deg, #18d4d0, #54b65a);
  border-bottom-left-radius: 22px;
  border-bottom-right-radius: 22px;
}
.livebar {
  display: flex;
  gap: 12px;
  align-items: center;
  background: rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.18);
  padding: 12px 14px;
  border-radius: 16px;
  color: white;
}
.live-label {
  font-weight: 900;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.22);
}
.live-text {
  font-weight: 800;
  opacity: 0.95;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.feedback {
  padding: 10px 12px;
  border-radius: 14px;
  font-weight: 900;
}
.feedback.ok {
  background: rgba(255, 255, 255, 0.2);
  color: #ffffff;
}
.feedback.bad {
  background: rgba(255, 0, 0, 0.18);
  color: #ffffff;
}
.mic-btn {
  border-radius: 16px;
  font-weight: 900;
}
.done-btn {
  border-radius: 16px;
  font-weight: 900;
}
.voice-table :deep(th) {
  font-weight: 900;
}
</style>
