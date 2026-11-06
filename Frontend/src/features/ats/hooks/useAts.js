import { useState, useCallback } from "react"
import { analyzeResume, getAtsAnalyses, getErrorMessage } from "../services/ats.api"

// Sirf ATS page ko ye state chahiye, isliye Context nahi, local state.
export const useAts = () => {
    const [ analyses, setAnalyses ] = useState([])   // newest first
    const [ loading, setLoading ] = useState(true)   // pehli baar history load ho rahi hai
    const [ running, setRunning ] = useState(false)  // naya analysis chal raha hai
    const [ error, setError ] = useState("")

    const load = useCallback(async (interviewReportId) => {
        setLoading(true)
        setError("")
        try {
            const data = await getAtsAnalyses(interviewReportId)
            setAnalyses(data.analyses)
        } catch (err) {
            setError(getErrorMessage(err, "Could not load ATS analysis."))
        } finally {
            setLoading(false)
        }
    }, [])

    const run = useCallback(async (interviewReportId, resumeText) => {
        setRunning(true)
        setError("")
        try {
            const body = resumeText ? { resumeText } : {}
            const data = await analyzeResume(interviewReportId, body)
            setAnalyses(prev => [ data.analysis, ...prev ])
            return data.analysis
        } catch (err) {
            setError(getErrorMessage(err, "Could not analyze the resume."))
            return null
        } finally {
            setRunning(false)
        }
    }, [])

    return { analyses, loading, running, error, setError, load, run }
}