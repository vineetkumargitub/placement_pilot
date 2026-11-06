import { useState, useCallback } from "react"
import { getJobs, createJob, updateJob, deleteJob, getErrorMessage } from "../services/jobs.api"

export const useJobs = () => {
    const [ applications, setApplications ] = useState([])
    const [ reports, setReports ] = useState([])        // form ke "link interview plan" dropdown ke liye
    const [ loading, setLoading ] = useState(true)
    const [ saving, setSaving ] = useState(false)
    const [ error, setError ] = useState("")

    const load = useCallback(async () => {
        setLoading(true)
        setError("")
        try {
            const data = await getJobs()
            setApplications(data.applications)
            setReports(data.reports)
        } catch (err) {
            setError(getErrorMessage(err, "Could not load your applications."))
        } finally {
            setLoading(false)
        }
    }, [])

    // Form wale actions { ok, message } return karte hain, taaki form khud error dikha sake
    const create = useCallback(async (form) => {
        setSaving(true)
        try {
            const data = await createJob(form)
            setApplications(prev => [ data.application, ...prev ])
            return { ok: true }
        } catch (err) {
            return { ok: false, message: getErrorMessage(err, "Could not save the application.") }
        } finally {
            setSaving(false)
        }
    }, [])

    const update = useCallback(async (id, form) => {
        setSaving(true)
        try {
            const data = await updateJob(id, form)
            setApplications(prev => prev.map(a => a._id === id ? data.application : a))
            return { ok: true }
        } catch (err) {
            return { ok: false, message: getErrorMessage(err, "Could not update the application.") }
        } finally {
            setSaving(false)
        }
    }, [])

    const remove = useCallback(async (id) => {
        setError("")
        try {
            await deleteJob(id)
            setApplications(prev => prev.filter(a => a._id !== id))
        } catch (err) {
            setError(getErrorMessage(err, "Could not delete the application."))
        }
    }, [])

    // Drag-and-drop / "Move to" dropdown: pehle UI badlo (turant), phir server. Fail ho to wapas.
    const moveTo = async (id, status) => {
        const current = applications.find(a => a._id === id)
        if (!current || current.status === status) return

        setError("")
        setApplications(prev => prev.map(a => a._id === id ? { ...a, status } : a))

        try {
            const data = await updateJob(id, { status })
            setApplications(prev => prev.map(a => a._id === id ? data.application : a))
        } catch (err) {
            setApplications(prev => prev.map(a => a._id === id ? { ...a, status: current.status } : a))
            setError(getErrorMessage(err, "Could not move the application."))
        }
    }

    return { applications, reports, loading, saving, error, load, create, update, remove, moveTo }
}