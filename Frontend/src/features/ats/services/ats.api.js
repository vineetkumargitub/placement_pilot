import axios from "axios"

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
    withCredentials: true
})

/** Server ka error message nikaalta hai (agar hai), warna default */
export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") =>
    error?.response?.data?.message || fallback

// resumeText optional hai: dene par original resume ki jagah wahi text analyze hota hai
export const analyzeResume = async (interviewReportId, body = {}) => {
    const response = await api.post(`/api/ats/analyze/${interviewReportId}`, body)
    return response.data
}

export const getAtsAnalyses = async (interviewReportId) => {
    const response = await api.get(`/api/ats/report/${interviewReportId}`)
    return response.data
}