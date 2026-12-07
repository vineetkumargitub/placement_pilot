import api from "../../../lib/api"


export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") =>
    error?.response?.data?.message || fallback

export const getRoadmapProgress = async (interviewReportId) => {
    const response = await api.get(`/api/progress/roadmap/${interviewReportId}`)
    return response.data
}

export const setRoadmapTask = async (interviewReportId, { day, taskIndex, done }) => {
    const response = await api.put(`/api/progress/roadmap/${interviewReportId}`, { day, taskIndex, done })
    return response.data
}


export const getDashboard = async (tzOffset) => {
    const response = await api.get("/api/progress/dashboard", { params: { tzOffset } })
    return response.data
}
