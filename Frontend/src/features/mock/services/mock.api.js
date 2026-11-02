import axios from "axios"

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
    withCredentials: true
})

/** Server ke error message ko nikaalta hai (agar hai), warna default */
export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") =>
    error?.response?.data?.message || fallback

export const startMockInterview = async (interviewReportId, options = {}) => {
    const response = await api.post(`/api/mock/start/${interviewReportId}`, options)
    return response.data
}

export const getMockInterview = async (sessionId) => {
    const response = await api.get(`/api/mock/${sessionId}`)
    return response.data
}

export const submitMockAnswer = async (sessionId, { questionIndex, answer }) => {
    const response = await api.post(`/api/mock/${sessionId}/answer`, { questionIndex, answer })
    return response.data
}

export const finishMockInterview = async (sessionId) => {
    const response = await api.post(`/api/mock/${sessionId}/finish`)
    return response.data
}

export const getAllMockInterviews = async () => {
    const response = await api.get("/api/mock")
    return response.data
}