import api from "../../../lib/api"


export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") =>
    error?.response?.data?.message || fallback


export const analyzeResume = async (interviewReportId, body = {}) => {
    const response = await api.post(`/api/ats/analyze/${interviewReportId}`, body)
    return response.data
}

export const getAtsAnalyses = async (interviewReportId) => {
    const response = await api.get(`/api/ats/report/${interviewReportId}`)
    return response.data
}
