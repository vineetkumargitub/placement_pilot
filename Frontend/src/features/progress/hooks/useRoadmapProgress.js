import { useState, useEffect, useCallback } from "react"
import { getRoadmapProgress, setRoadmapTask, getErrorMessage } from "../services/progress.api"

export const useRoadmapProgress = (interviewId) => {
    const [ completed, setCompleted ] = useState(() => new Set())
    const [ error, setError ] = useState("")

    useEffect(() => {
        if (!interviewId) return
        let cancelled = false   // user page chhod de to purani request ka result ignore karo

        getRoadmapProgress(interviewId)
            .then(data => { if (!cancelled) setCompleted(new Set(data.completed)) })
            .catch(() => { /* progress load na ho to roadmap phir bhi dikhega, bas ticks nahi */ })

        return () => { cancelled = true }
    }, [ interviewId ])

    const toggleTask = useCallback(async (day, taskIndex, done) => {
        const key = `${day}-${taskIndex}`


        setCompleted(prev => {
            const next = new Set(prev)
            if (done) next.add(key); else next.delete(key)
            return next
        })

        try {
            await setRoadmapTask(interviewId, { day, taskIndex, done })
            setError("")
        } catch (err) {
           
            setCompleted(prev => {
                const next = new Set(prev)
                if (done) next.delete(key); else next.add(key)
                return next
            })
            setError(getErrorMessage(err, "Could not save your progress."))
        }
    }, [ interviewId ])

    return { completed, toggleTask, error }
}