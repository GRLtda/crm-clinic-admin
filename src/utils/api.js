import axios from 'axios'
import { useAuthStore } from '../stores/auth'
import { API_BASE_URL, COOKIE_REQUEST, useApiEnvelope } from './apiResponse'

const api = axios.create({ baseURL: API_BASE_URL, ...COOKIE_REQUEST })

// Antes dos demais: entrega o `data` do envelope v2 e facilita a leitura do erro.
useApiEnvelope(api)

// Trata a expiração do acesso (401) e a troca de senha obrigatória (403)
api.interceptors.response.use((response) => response, async (error) => {
    const originalRequest = error.config
    const authStore = useAuthStore()

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
        originalRequest._retry = true
        const result = await authStore.refreshTokenAction()
        if (result === 'ok') return api(originalRequest)
        if (result === 'expired') authStore.expire()
    } else if (error.response?.status === 401) {
        // Renovou e mesmo assim foi recusado: o acesso foi encerrado.
        authStore.expire()
    }

    if (error.response?.status === 403 && error.response?.data?.mustChangePassword) {
        authStore.mustChangePassword = true
        localStorage.setItem('must_change_password', 'true')
        window.location.href = '/change-password'
    }

    return Promise.reject(error)
})

export default api
