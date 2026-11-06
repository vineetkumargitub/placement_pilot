import { useState, useCallback } from "react"
import { getDashboard, getErrorMessage } from "../services/progress.api"

export const useDashboard = () => {
    const [ data, setData ] = useState(null)
    const [ loading, setLoading ] = useState(true)
    const [ error, setError ] = useState("")

    const load = useCallback(async () => {
        setLoading(true)
        setError("")
        try {
            const result = await getDashboard(new Date().getTimezoneOffset())
            setData(result)
        } catch (err) {
            setError(getErrorMessage(err, "Could not load your dashboard."))
        } finally {
            setLoading(false)
        }
    }, [])

    return { data, loading, error, load }
}