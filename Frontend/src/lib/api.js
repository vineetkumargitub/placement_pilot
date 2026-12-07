import axios from "axios"

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
    withCredentials: true
})

// Keep the httpOnly cookie as the primary credential. The persisted bearer token
// also supports cross-origin deployments and survives page refreshes.
api.interceptors.request.use((config) => {
    const token = window.localStorage.getItem("authToken")
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

export const saveAuthToken = (token) => {
    if (token) window.localStorage.setItem("authToken", token)
}

export const clearAuthToken = () => window.localStorage.removeItem("authToken")

export default api
