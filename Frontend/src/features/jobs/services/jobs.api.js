import axios from "axios"

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
    withCredentials: true
})

/** Server ka error message nikaalta hai (agar hai), warna default */
export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") =>
    error?.response?.data?.message || fallback

export const getJobs = async () => {
    const response = await api.get("/api/jobs")
    return response.data
}

export const createJob = async (body) => {
    const response = await api.post("/api/jobs", body)
    return response.data
}

export const updateJob = async (id, body) => {
    const response = await api.patch(`/api/jobs/${id}`, body)
    return response.data
}

export const deleteJob = async (id) => {
    const response = await api.delete(`/api/jobs/${id}`)
    return response.data
}