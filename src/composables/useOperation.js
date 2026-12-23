import { onMounted, onUnmounted, ref } from 'vue'
import { failureMessage, getOperation } from '@/utils/operation'

const EMPTY = { whatsappAvailable: true, paused: false, truncated: false, agents: [], leads: [], conversations: [], handoffs: [] }
const EVERY_MS = 20_000

/** Dados da Operação, renovados a cada 20 s enquanto a aba está visível. */
export function useOperation() {
  const data = ref(EMPTY)
  const loading = ref(true)
  const error = ref('')
  let timer = null
  let latest = 0

  async function load() {
    const mine = ++latest
    try {
      const response = await getOperation()
      if (mine !== latest) return // Uma leitura mais nova já saiu.
      data.value = response.data
      error.value = ''
    } catch (e) {
      if (mine === latest) error.value = failureMessage(e, 'Os dados não foram atualizados')
    } finally {
      if (mine === latest) loading.value = false
    }
  }
  const tick = () => { if (!document.hidden) load() }

  onMounted(() => { load(); timer = setInterval(tick, EVERY_MS); document.addEventListener('visibilitychange', tick) })
  onUnmounted(() => { latest++; clearInterval(timer); document.removeEventListener('visibilitychange', tick) })
  return { data, loading, error, load }
}
