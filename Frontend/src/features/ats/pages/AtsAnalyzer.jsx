import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router"
import "../style/ats.scss"
import Loader from "../../auth/components/Loader"
import { useAts } from "../hooks/useAts"

const scoreClass = (s) => s >= 80 ? "score--high" : s >= 60 ? "score--mid" : "score--low"
const IMPORTANCE_ORDER = { high: 0, medium: 1, low: 2 }
const byImportance = (a, b) => IMPORTANCE_ORDER[ a.importance ] - IMPORTANCE_ORDER[ b.importance ]

const ScoreRing = ({ label, value, big }) => (
    <div className="ats-score">
        <div className={`ats-ring ${big ? "ats-ring--big" : ""} ${scoreClass(value)}`}>
            <span>{value}</span><small>%</small>
        </div>
        <p className="ats-score__label">{label}</p>
    </div>
)

const KeywordChip = ({ k }) => (
    <span className={`ats-kw ats-kw--${k.found ? "found" : "missing"} ats-kw--${k.importance}`} title={`${k.importance} priority · ${k.category}`}>
        {k.found ? "✓" : "✕"} {k.keyword}
    </span>
)

const SectionCard = ({ s }) => (
    <div className="ats-section">
        <div className="ats-section__head">
            <h3>{s.name}</h3>
            <span className={`ats-chip ${scoreClass(s.score)}`}>{s.score}/100</span>
        </div>
        <div className="ats-bar"><div className={`ats-bar__fill ${scoreClass(s.score)}`} style={{ width: `${s.score}%` }} /></div>
        <p className="ats-section__feedback">{s.feedback}</p>
        {s.suggestions?.length > 0 && (
            <ul>{s.suggestions.map((x, i) => <li key={i}>{x}</li>)}</ul>
        )}
    </div>
)

const AtsAnalyzer = () => {
    const { interviewId } = useParams()
    const navigate = useNavigate()
    const { analyses, loading, running, error, load, run } = useAts()

    const [ showPaste, setShowPaste ] = useState(false)
    const [ pasted, setPasted ] = useState("")

    useEffect(() => {
        load(interviewId)
    }, [ interviewId, load ])

    if (loading) {
        return <Loader text="Loading ATS analysis..." />
    }

    const latest = analyses[ 0 ]
    // history chronological (purana -> naya) taaki trend dikhe
    const trend = [ ...analyses ].reverse()

    const backToReport = () => navigate(`/interview/${interviewId}`)

    const handleRun = async () => {
        const result = await run(interviewId, showPaste ? pasted : undefined)
        if (result && showPaste) {
            setPasted("")
            setShowPaste(false)
        }
    }

    const runDisabled = running || (showPaste && pasted.trim().length < 100)

    return (
        <div className="ats-page">
            <div className="ats-card">
                <div className="ats-topbar">
                    <button className="ats-link" onClick={backToReport}>← Back to report</button>
                </div>

                <h1 className="ats-title">ATS Score Analyzer</h1>
                <p className="ats-subtitle">See how well your resume matches this job description and what to fix first.</p>

                {error && <p className="ats-error">{error}</p>}

                {!latest && (
                    <div className="ats-empty">
                        <p>No analysis yet for this report. Run the analyzer on the resume you uploaded.</p>
                    </div>
                )}

                {latest && (
                    <>
                        {/* ── Scores ── */}
                        <div className="ats-scores">
                            <ScoreRing label="ATS Score" value={latest.atsScore} big />
                            <ScoreRing label="Keyword match" value={latest.keywordScore} />
                            <ScoreRing label="Section quality" value={latest.sectionScore} />
                            <p className="ats-summary">{latest.summary}</p>
                        </div>

                        {trend.length > 1 && (
                            <div className="ats-trend">
                                <span className="ats-trend__label">Score history</span>
                                {trend.map((a, i) => (
                                    <span key={a._id} className="ats-trend__item">
                                        {i > 0 && <span className="ats-trend__arrow">→</span>}
                                        <span className={`ats-chip ${scoreClass(a.atsScore)}`}>{a.atsScore}</span>
                                    </span>
                                ))}
                            </div>
                        )}

                        {/* ── Top fixes ── */}
                        {latest.topFixes?.length > 0 && (
                            <>
                                <h2 className="ats-h2">Fix these first</h2>
                                <ol className="ats-fixes">
                                    {latest.topFixes.map((f, i) => <li key={i}>{f}</li>)}
                                </ol>
                            </>
                        )}

                        {/* ── Keywords ── */}
                        <h2 className="ats-h2">Keywords from the job description</h2>
                        <p className="ats-hint">
                            {latest.keywords.filter(k => k.found).length} of {latest.keywords.length} found in your resume. High-priority ones count most.
                        </p>
                        <div className="ats-kw-group">
                            <p className="ats-kw-title">Missing</p>
                            <div className="ats-kw-list">
                                {latest.keywords.filter(k => !k.found).sort(byImportance).map((k, i) => <KeywordChip key={i} k={k} />)}
                                {latest.keywords.every(k => k.found) && <span className="ats-hint">Nothing missing. Great!</span>}
                            </div>
                        </div>
                        <div className="ats-kw-group">
                            <p className="ats-kw-title">Found</p>
                            <div className="ats-kw-list">
                                {latest.keywords.filter(k => k.found).sort(byImportance).map((k, i) => <KeywordChip key={i} k={k} />)}
                            </div>
                        </div>

                        {/* ── Sections ── */}
                        <h2 className="ats-h2">Section-wise review</h2>
                        <div className="ats-sections">
                            {latest.sections.map((s) => <SectionCard key={s.name} s={s} />)}
                        </div>

                        {/* ── Bullet rewrites ── */}
                        {latest.bulletRewrites?.length > 0 && (
                            <>
                                <h2 className="ats-h2">Suggested bullet rewrites</h2>
                                <p className="ats-hint">Replace anything in [brackets] with your real numbers. Don't add claims that aren't true.</p>
                                {latest.bulletRewrites.map((b, i) => (
                                    <div key={i} className="ats-rewrite">
                                        <p className="ats-rewrite__old"><span>Before</span>{b.original}</p>
                                        <p className="ats-rewrite__new"><span>After</span>{b.improved}</p>
                                        <p className="ats-rewrite__why">{b.reason}</p>
                                    </div>
                                ))}
                            </>
                        )}
                    </>
                )}

                {/* ── Run / re-run ── */}
                <div className="ats-run">
                    {latest && (
                        <label className="ats-toggle">
                            <input type="checkbox" checked={showPaste} onChange={(e) => setShowPaste(e.target.checked)} disabled={running} />
                            I updated my resume. Paste the new text to check again
                        </label>
                    )}

                    {showPaste && (
                        <>
                            <textarea
                                className="ats-textarea"
                                placeholder="Paste your updated resume text here..."
                                value={pasted}
                                onChange={(e) => setPasted(e.target.value)}
                                maxLength={15000}
                                disabled={running}
                            />
                            <span className="ats-counter">{pasted.length} / 15000 (min 100)</span>
                        </>
                    )}

                    <button className="button primary-button" onClick={handleRun} disabled={runDisabled}>
                        {running ? "Analyzing... this can take up to 30 seconds" : latest ? (showPaste ? "Check updated resume" : "Run again") : "Run ATS analysis"}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default AtsAnalyzer