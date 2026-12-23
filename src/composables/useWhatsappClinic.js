import { ref, watch, toValue } from 'vue'
import api from '@/utils/api'
import { whatsappError } from '@/utils/whatsappClinics'

/**
 * Busca o WhatsApp de uma clínica (GET /whatsapp/clinics/:id). `clinicId` pode ser ref ou getter.
 * Ignora respostas antigas quando o id muda. Ver docs/WHATSAPP_CLINICAS.md.
 */
export function useWhatsappClinic(clinicId) {
  const data = ref(null)
  const loading = ref(true)
  const error = ref('')
  let requestId = 0

  async function load() {
    const id = ++requestId
    const clinic = toValue(clinicId)
    if (!clinic) return
    loading.value = true
    error.value = ''
    try {
      const response = await api.get(`/whatsapp/clinics/${clinic}`)
      if (id === requestId) data.value = response.data
    } catch (err) {
      if (id === requestId) error.value = whatsappError(err)
    } finally {
      if (id === requestId) loading.value = false
    }
  }

  watch(() => toValue(clinicId), () => { data.value = null; load() }, { immediate: true })
  return { data, loading, error, load }
}
