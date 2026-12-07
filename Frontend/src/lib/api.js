import axios from "axios"

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
    withCredentials: true
})

// Keep the httpOnly cookie as the primary credential. This session-only fallback
// supports browsers that do not send cross-origin cookies for the API host.
api.interceptors.request.use((config) => {
    const token = window.sessionStorage.getItem("authToken")
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

export const saveAuthToken = (token) => {
    if (token) window.sessionStorage.setItem("authToken", token)
}

export const clearAuthToken = () => window.sessionStorage.removeItem("authToken")

export default api
