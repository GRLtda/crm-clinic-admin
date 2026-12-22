import axios from 'axios'
import { useAuthStore } from '../stores/auth'
import { useApiEnvelope } from './apiResponse'

export function setupAxiosInterceptors(router) {
    // Algumas stores usam o axios direto: mesmo tratamento do envelope v2.
    useApiEnvelope(axios)
    axios.interceptors.response.use(
        (response) => response,
        (error) => {
            if (error.response && error.response.status === 401) {
                const authStore = useAuthStore()

                if (authStore.token) {
                    authStore.logout()
                }
            }
            return Promise.reject(error)
        }
    )
}
