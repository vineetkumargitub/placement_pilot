import { useState, useCallback } from "react"
import {
    startMockInterview,
    getMockInterview,
    submitMockAnswer,
    finishMockInterview,
    getErrorMessage
} from "../services/mock.api"


export const useMock = () => {
    const [ session, setSession ] = useState(null)
    const [ loading, setLoading ] = useState(false)      
    const [ submitting, setSubmitting ] = useState(false)
    const [ error, setError ] = useState("")

    const startMock = useCallback(async (interviewReportId, options) => {
        setSubmitting(true)
        setError("")
        try {
            const data = await startMockInterview(interviewReportId, options)
            setSession(data.session)
            return data.session
        } catch (err) {
            setError(getErrorMessage(err, "Could not start the mock interview."))
            return null
        } finally {
            setSubmitting(false)
        }
    }, [])

    const loadSession = useCallback(async (sessionId) => {
        setLoading(true)
        setError("")
        try {
            const data = await getMockInterview(sessionId)
            setSession(data.session)
            return data.session
        } catch (err) {
            setError(getErrorMessage(err, "Could not load this mock interview."))
            return null
        } finally {
            setLoading(false)
        }
    }, [])

    const submitAnswer = useCallback(async (sessionId, questionIndex, answer) => {
        setSubmitting(true)
        setError("")
        try {
            const data = await submitMockAnswer(sessionId, { questionIndex, answer })
     
            setSession(prev => {
                if (!prev) return prev
                const questions = [ ...prev.questions ]
                questions[ data.questionIndex ] = data.question
                return { ...prev, questions }
            })
            return data.question
        } catch (err) {
            setError(getErrorMessage(err, "Could not evaluate your answer."))
            return null
        } finally {
            setSubmitting(false)
        }
    }, [])

    const finish = useCallback(async (sessionId) => {
        setSubmitting(true)
        setError("")
        try {
            const data = await finishMockInterview(sessionId)
            setSession(data.session)
            return data.session
        } catch (err) {
            setError(getErrorMessage(err, "Could not finish the mock interview."))
            return null
        } finally {
            setSubmitting(false)
        }
    }, [])

    return { session, loading, submitting, error, setError, startMock, loadSession, submitAnswer, finish }
}