import axios from "axios"

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
    withCredentials: true
})

/** Server ka error message nikaalta hai (agar hai), warna default. 429 (rate limit) ka message bhi yahin se aata hai. */
export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") =>
    error?.response?.data?.message || fallback

export const forgotPassword = async (email) => {
    const response = await api.post("/api/account/forgot-password", { email })
    return response.data
}

export const resetPassword = async ({ token, password }) => {
    const response = await api.post("/api/account/reset-password", { token, password })
    return response.data
}

export const changePassword = async ({ currentPassword, newPassword }) => {
    const response = await api.post("/api/account/change-password", { currentPassword, newPassword })
    return response.data
}

// axios mein DELETE ke saath body bhejne ke liye { data: ... } dena padta hai
export const deleteAccount = async (password) => {
    const response = await api.delete("/api/account", { data: { password } })
    return response.data
}