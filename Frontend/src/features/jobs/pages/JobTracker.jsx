import { useState, useEffect, useMemo } from "react"
import { Link, useNavigate } from "react-router"
import "../style/jobs.scss"
import Loader from "../../auth/components/Loader"
import { useJobs } from "../hooks/useJobs"

const COLUMNS = [
    { id: "wishlist", label: "Wishlist" },
    { id: "applied", label: "Applied" },
    { id: "interview", label: "Interview" },
    { id: "offer", label: "Offer" },
    { id: "rejected", label: "Rejected" }
]

const EMPTY_FORM = {
    company: "", role: "", status: "wishlist", jobUrl: "", location: "",
    salary: "", notes: "", appliedDate: "", followUpDate: "", interviewReport: ""
}

// Date-only fields UTC midnight par store hote hain, isliye UTC mein hi dikhao (warna ek din peeche dikh sakta hai)
const formatDate = (d) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" })
const dateInputValue = (d) => d ? String(d).slice(0, 10) : ""
const todayKey = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)

const formFromApplication = (a) => ({
    company: a.company, role: a.role, status: a.status,
    jobUrl: a.jobUrl || "", location: a.location || "", salary: a.salary || "", notes: a.notes || "",
    appliedDate: dateInputValue(a.appliedDate), followUpDate: dateInputValue(a.followUpDate),
    interviewReport: a.interviewReport || ""
})

// ── Add / Edit form (modal) ──────────────────────────────────────────────────
const JobForm = ({ initial, reports, saving, onSave, onClose }) => {
    const [ form, setForm ] = useState(initial)
    const [ formError, setFormError ] = useState("")

    const set = (key) => (e) => setForm(prev => ({ ...prev, [ key ]: e.target.value }))

    const handleSubmit = async (e) => {
        e.preventDefault()
        setFormError("")
        const result = await onSave(form)
        if (result.ok) onClose()
        else setFormError(result.message)
    }

    return (
        <div className="jobs-overlay" onClick={onClose}>
            <form className="jobs-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
                <h2>{initial.company ? "Edit application" : "Add application"}</h2>

                <div className="jobs-grid">
                    <label>Company *
                        <input value={form.company} onChange={set("company")} maxLength={100} required autoFocus />
                    </label>
                    <label>Role *
                        <input value={form.role} onChange={set("role")} maxLength={120} required />
                    </label>
                    <label>Status
                        <select value={form.status} onChange={set("status")}>
                            {COLUMNS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                        </select>
                    </label>
                    <label>Location
                        <input value={form.location} onChange={set("location")} maxLength={100} />
                    </label>
                    <label>Applied on
                        <input type="date" value={form.appliedDate} onChange={set("appliedDate")} />
                    </label>
                    <label>Follow up on
                        <input type="date" value={form.followUpDate} onChange={set("followUpDate")} />
                    </label>
                    <label>Salary / CTC
                        <input value={form.salary} onChange={set("salary")} maxLength={60} placeholder="e.g. 12 LPA" />
                    </label>
                    <label>Job link
                        <input type="url" value={form.jobUrl} onChange={set("jobUrl")} maxLength={500} placeholder="https://..." />
                    </label>
                </div>

                <label>Linked interview plan
                    <select value={form.interviewReport} onChange={set("interviewReport")}>
                        <option value="">None</option>
                        {reports.map(r => <option key={r._id} value={r._id}>{r.title} ({r.matchScore}% match)</option>)}
                    </select>
                </label>

                <label>Notes
                    <textarea value={form.notes} onChange={set("notes")} maxLength={2000} rows={4} placeholder="Recruiter name, referral, things to remember..." />
                </label>

                {formError && <p className="jobs-error">{formError}</p>}

                <div className="jobs-modal__actions">
                    <button type="button" className="button secondary-button" onClick={onClose} disabled={saving}>Cancel</button>
                    <button type="submit" className="button primary-button" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
                </div>
            </form>
        </div>
    )
}

// ── Main page ────────────────────────────────────────────────────────────────
const JobTracker = () => {
    const navigate = useNavigate()
    const { applications, reports, loading, saving, error, load, create, update, remove, moveTo } = useJobs()

    const [ formTarget, setFormTarget ] = useState(null)   // null = band, "new" = naya, object = edit
    const [ query, setQuery ] = useState("")
    const [ draggingId, setDraggingId ] = useState(null)
    const [ dragOver, setDragOver ] = useState(null)

    useEffect(() => {
        load()
    }, [ load ])

    const reportById = useMemo(() => new Map(reports.map(r => [ r._id, r ])), [ reports ])

    const visible = useMemo(() => {
        const text = query.trim().toLowerCase()
        if (!text) return applications
        return applications.filter(a => `${a.company} ${a.role}`.toLowerCase().includes(text))
    }, [ applications, query ])

    // ── stats ──
    const applied = applications.filter(a => a.status !== "wishlist")
    // statusHistory se pata chalta hai ki application kabhi interview tak pahunchi thi, chahe ab rejected ho
    const reachedInterview = applied.filter(a =>
        a.status === "interview" || a.status === "offer" ||
        a.statusHistory?.some(h => h.status === "interview" || h.status === "offer")
    )
    const interviewRate = applied.length ? Math.round((reachedInterview.length / applied.length) * 100) : null
    const inProgress = applications.filter(a => a.status === "applied" || a.status === "interview").length
    const offers = applications.filter(a => a.status === "offer").length

    if (loading) {
        return <Loader text="Loading your applications..." />
    }

    const handleSave = (form) => formTarget === "new" ? create(form) : update(formTarget._id, form)

    const handleDelete = (a) => {
        if (window.confirm(`Delete "${a.role}" at ${a.company}?`)) remove(a._id)
    }

    const handleDrop = (e, columnId) => {
        e.preventDefault()
        const id = e.dataTransfer.getData("text/plain")
        setDragOver(null)
        setDraggingId(null)
        if (id) moveTo(id, columnId)
    }

    return (
        <div className="jobs-page">
            <div className="jobs-wrap">
                <div className="jobs-topbar">
                    <Link to="/" className="jobs-link">← Home</Link>
                </div>

                <div className="jobs-header">
                    <div>
                        <h1 className="jobs-title">Job Tracker</h1>
                        <p className="jobs-subtitle">Drag cards between columns as your applications move forward.</p>
                    </div>
                    <button className="button primary-button" onClick={() => setFormTarget("new")}>+ Add application</button>
                </div>

                {error && <p className="jobs-error">{error}</p>}

                <div className="jobs-stats">
                    <div><strong>{applications.length}</strong><span>Tracked</span></div>
                    <div><strong>{inProgress}</strong><span>In progress</span></div>
                    <div><strong>{interviewRate === null ? "-" : `${interviewRate}%`}</strong><span>Interview rate</span></div>
                    <div><strong>{offers}</strong><span>Offers</span></div>
                </div>

                <input
                    className="jobs-search"
                    placeholder="Search by company or role..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />

                {applications.length === 0 && (
                    <p className="jobs-empty">No applications yet. Click "Add application" to start tracking.</p>
                )}

                <div className="jobs-board">
                    {COLUMNS.map(col => {
                        const cards = visible.filter(a => a.status === col.id)
                        return (
                            <div
                                key={col.id}
                                className={`jobs-col jobs-col--${col.id} ${dragOver === col.id ? "jobs-col--over" : ""}`}
                                onDragOver={(e) => { e.preventDefault(); if (dragOver !== col.id) setDragOver(col.id) }}
                                onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(null) }}
                                onDrop={(e) => handleDrop(e, col.id)}
                            >
                                <div className="jobs-col__head">
                                    <h3>{col.label}</h3>
                                    <span>{cards.length}</span>
                                </div>

                                <div className="jobs-col__cards">
                                    {cards.map(a => {
                                        const plan = a.interviewReport ? reportById.get(a.interviewReport) : null
                                        const followDue = a.followUpDate && (a.status === "applied" || a.status === "interview")
                                            && dateInputValue(a.followUpDate) <= todayKey()

                                        return (
                                            <div
                                                key={a._id}
                                                className={`jobs-card ${draggingId === a._id ? "jobs-card--dragging" : ""}`}
                                                draggable
                                                onDragStart={(e) => {
                                                    e.dataTransfer.setData("text/plain", a._id)
                                                    e.dataTransfer.effectAllowed = "move"
                                                    setDraggingId(a._id)
                                                }}
                                                onDragEnd={() => { setDraggingId(null); setDragOver(null) }}
                                            >
                                                <p className="jobs-card__company">{a.company}</p>
                                                <p className="jobs-card__role">{a.role}</p>

                                                <div className="jobs-card__meta">
                                                    {a.location && <span>📍 {a.location}</span>}
                                                    {a.salary && <span>💰 {a.salary}</span>}
                                                    {a.appliedDate && <span>Applied {formatDate(a.appliedDate)}</span>}
                                                </div>

                                                {a.followUpDate && (
                                                    <span className={`jobs-badge ${followDue ? "jobs-badge--due" : ""}`}>
                                                        {followDue ? "Follow up due" : `Follow up ${formatDate(a.followUpDate)}`}
                                                    </span>
                                                )}

                                                {plan && (
                                                    <button className="jobs-plan" onClick={() => navigate(`/interview/${plan._id}`)}>
                                                        Plan: {plan.title} ({plan.matchScore}%)
                                                    </button>
                                                )}

                                                {a.notes && <p className="jobs-card__notes">{a.notes}</p>}

                                                <div className="jobs-card__footer">
                                                    <select
                                                        value={a.status}
                                                        onChange={(e) => moveTo(a._id, e.target.value)}
                                                        aria-label="Move to column"
                                                    >
                                                        {COLUMNS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                                                    </select>
                                                    <div className="jobs-card__actions">
                                                        {a.jobUrl && <a href={a.jobUrl} target="_blank" rel="noopener noreferrer">Job post ↗</a>}
                                                        <button onClick={() => setFormTarget(a)}>Edit</button>
                                                        <button onClick={() => handleDelete(a)}>Delete</button>
                                                    </div>
                                                </div>
                                            </div>
                                        )
                                    })}
                                    {cards.length === 0 && <p className="jobs-col__empty">Drop here</p>}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            {formTarget && (
                <JobForm
                    initial={formTarget === "new" ? EMPTY_FORM : formFromApplication(formTarget)}
                    reports={reports}
                    saving={saving}
                    onSave={handleSave}
                    onClose={() => setFormTarget(null)}
                />
            )}
        </div>
    )
}

export default JobTracker