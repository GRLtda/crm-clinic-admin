import axios from 'axios'
import { useApiEnvelope } from './apiResponse'

/** O login e a renovação usam o axios direto (stores/auth): mesmo tratamento do envelope v2. */
export function setupAxiosInterceptors() {
    useApiEnvelope(axios)
}
