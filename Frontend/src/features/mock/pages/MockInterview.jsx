import { useState, useEffect, useRef } from "react"
import { useParams, useNavigate } from "react-router"
import "../style/mock.scss"
import Loader from "../../auth/components/Loader"
import { useMock } from "../hooks/useMock"

const SpeechRecognition = typeof window !== "undefined"
    ? (window.SpeechRecognition || window.webkitSpeechRecognition)
    : null

const scoreClass = (score10) => score10 >= 8 ? "score--high" : score10 >= 5 ? "score--mid" : "score--low"
const overallClass = (score100) => score100 >= 80 ? "score--high" : score100 >= 60 ? "score--mid" : "score--low"

// ── Ek question ka feedback ──────────────────────────────────────────────────
const FeedbackPanel = ({ q }) => (
    <div className="mock-feedback">
        <div className="mock-feedback__score">
            <span className={`mock-chip ${scoreClass(q.score)}`}>{q.score}/10</span>
            <p>{q.feedback}</p>
        </div>

        {q.strengths?.length > 0 && (
            <div className="mock-feedback__block">
                <span className="mock-tag mock-tag--good">Strengths</span>
                <ul>{q.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
        )}
        {q.improvements?.length > 0 && (
            <div className="mock-feedback__block">
                <span className="mock-tag mock-tag--improve">Improve</span>
                <ul>{q.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
        )}
        <div className="mock-feedback__block">
            <span className="mock-tag mock-tag--ideal">Model Answer</span>
            <p>{q.idealAnswer}</p>
        </div>
    </div>
)

// ── Final summary screen ─────────────────────────────────────────────────────
const Summary = ({ session, onBack, onRetake, retaking }) => {
    const answered = session.questions.filter(q => q.answered)
    return (
        <div className="mock-page">
            <div className="mock-card">
                <h1 className="mock-title">Mock Interview Result</h1>
                <p className="mock-subtitle">{session.title}</p>

                <div className="mock-summary">
                    <div className={`mock-ring ${overallClass(session.overallScore)}`}>
                        <span>{session.overallScore}</span><small>%</small>
                    </div>
                    <div>
                        <p className="mock-summary__meta">Answered {answered.length} of {session.questions.length} questions</p>
                        <p className="mock-summary__text">{session.overallFeedback}</p>
                    </div>
                </div>

                <h2 className="mock-section-title">Question review</h2>
                {session.questions.map((q, i) => (
                    <details key={i} className="mock-review">
                        <summary>
                            <span className="mock-review__q">Q{i + 1}. {q.question}</span>
                            {q.answered
                                ? <span className={`mock-chip ${scoreClass(q.score)}`}>{q.score}/10</span>
                                : <span className="mock-chip mock-chip--skipped">Skipped</span>}
                        </summary>
                        {q.answered && (
                            <div className="mock-review__body">
                                <p className="mock-review__label">Your answer</p>
                                <p className="mock-review__answer">{q.userAnswer}</p>
                                <FeedbackPanel q={q} />
                            </div>
                        )}
                    </details>
                ))}

                <div className="mock-actions">
                    <button className="button secondary-button" onClick={onBack}>Back to report</button>
                    <button className="button primary-button" onClick={onRetake} disabled={retaking}>
                        {retaking ? "Starting..." : "Retake with new questions"}
                    </button>
                </div>
            </div>
        </div>
    )
}

// ── Main page ────────────────────────────────────────────────────────────────
const MockInterview = () => {
    const { sessionId } = useParams()
    const navigate = useNavigate()
    const { session, loading, submitting, error, setError, loadSession, submitAnswer, finish, startMock } = useMock()

    const [ current, setCurrent ] = useState(0)
    const [ answer, setAnswer ] = useState("")
    const [ editing, setEditing ] = useState(false)   // answered question ko dobara try karna
    const [ listening, setListening ] = useState(false)
    const initialised = useRef(false)
    const recognitionRef = useRef(null)

    // session load
    useEffect(() => {
        initialised.current = false
        loadSession(sessionId)
    }, [ sessionId, loadSession ])

    // pehli baar load hone par pehle unanswered question par jao
    useEffect(() => {
        if (session && !initialised.current) {
            const firstUnanswered = session.questions.findIndex(q => !q.answered)
            setCurrent(firstUnanswered === -1 ? 0 : firstUnanswered)
            initialised.current = true
        }
    }, [ session ])

    // page chhodte waqt mic band
    useEffect(() => () => recognitionRef.current?.stop(), [])

    const stopMic = () => {
        recognitionRef.current?.stop()
        setListening(false)
    }

    const toggleMic = () => {
        if (!SpeechRecognition) return
        if (listening) {
            stopMic()
            return
        }
        const rec = new SpeechRecognition()
        rec.lang = "en-IN"
        rec.continuous = true
        rec.interimResults = false
        rec.onresult = (e) => {
            let text = ""
            for (let i = e.resultIndex; i < e.results.length; i++) {
                if (e.results[ i ].isFinal) text += e.results[ i ][ 0 ].transcript + " "
            }
            if (text.trim()) setAnswer(prev => (prev ? prev + " " : "") + text.trim())
        }
        rec.onend = () => setListening(false)
        rec.onerror = () => setListening(false)
        recognitionRef.current = rec
        rec.start()
        setListening(true)
    }

    if (loading || (!session && !error)) {
        return <Loader text="Loading your mock interview..." />
    }

    if (!session) {
        return (
            <div className="mock-page">
                <div className="mock-card">
                    <p className="mock-error">{error}</p>
                    <button className="button primary-button" onClick={() => navigate("/")}>Go home</button>
                </div>
            </div>
        )
    }

    const goBackToReport = () => navigate(`/interview/${session.interviewReport}`)

    const handleRetake = async () => {
        const next = await startMock(session.interviewReport)
        if (next) navigate(`/mock/${next._id}`)
    }

    if (session.status === "completed") {
        return <Summary session={session} onBack={goBackToReport} onRetake={handleRetake} retaking={submitting} />
    }

    const total = session.questions.length
    const q = session.questions[ current ]
    const answeredCount = session.questions.filter(x => x.answered).length
    const showFeedback = q.answered && !editing
    const isLast = current === total - 1

    const goTo = (index) => {
        stopMic()
        setError("")
        setAnswer("")
        setEditing(false)
        setCurrent(index)
    }

    const handleSubmit = async () => {
        stopMic()
        const result = await submitAnswer(sessionId, current, answer)
        if (result) {
            setEditing(false)
            setAnswer("")
        }
    }

    const handleFinish = async () => {
        stopMic()
        await finish(sessionId)
    }

    return (
        <div className="mock-page">
            <div className="mock-card">
                <div className="mock-topbar">
                    <button className="mock-link" onClick={goBackToReport}>← Back to report</button>
                    <span className="mock-progress-text">Question {current + 1} of {total} · {answeredCount} answered</span>
                </div>

                <div className="mock-progress">
                    <div className="mock-progress__bar" style={{ width: `${(answeredCount / total) * 100}%` }} />
                </div>

                <span className={`mock-tag mock-tag--${q.type}`}>{q.type === "technical" ? "Technical" : "Behavioral"}</span>
                <h2 className="mock-question">{q.question}</h2>

                {showFeedback ? (
                    <>
                        <p className="mock-review__label">Your answer</p>
                        <p className="mock-review__answer">{q.userAnswer}</p>
                        <FeedbackPanel q={q} />
                        <button className="mock-link" onClick={() => { setAnswer(q.userAnswer); setEditing(true) }}>
                            Try this question again
                        </button>
                    </>
                ) : (
                    <>
                        <textarea
                            className="mock-textarea"
                            placeholder="Type your answer like you would say it in a real interview..."
                            value={answer}
                            onChange={(e) => setAnswer(e.target.value)}
                            maxLength={3000}
                            disabled={submitting}
                        />
                        <div className="mock-input-row">
                            <span className="mock-counter">{answer.length} / 3000</span>
                            {SpeechRecognition && (
                                <button
                                    type="button"
                                    className={`button secondary-button ${listening ? "is-listening" : ""}`}
                                    onClick={toggleMic}
                                    disabled={submitting}
                                >
                                    {listening ? "■ Stop recording" : "🎤 Speak answer"}
                                </button>
                            )}
                        </div>
                    </>
                )}

                {error && <p className="mock-error">{error}</p>}

                <div className="mock-actions">
                    <button className="button secondary-button" onClick={() => goTo(current - 1)} disabled={current === 0 || submitting}>
                        Previous
                    </button>

                    {!showFeedback && (
                        <button
                            className="button primary-button"
                            onClick={handleSubmit}
                            disabled={submitting || answer.trim().length < 5}
                        >
                            {submitting ? "AI is evaluating..." : "Submit answer"}
                        </button>
                    )}

                    {!isLast && (
                        <button className="button secondary-button" onClick={() => goTo(current + 1)} disabled={submitting}>
                            {showFeedback ? "Next" : "Skip"}
                        </button>
                    )}

                    {answeredCount > 0 && (
                        <button className="button primary-button" onClick={handleFinish} disabled={submitting}>
                            Finish interview
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

export default MockInterview