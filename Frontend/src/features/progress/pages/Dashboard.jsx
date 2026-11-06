import { useEffect } from "react"
import { Link, useNavigate } from "react-router"
import "../style/dashboard.scss"
import Loader from "../../auth/components/Loader"
import { useDashboard } from "../hooks/useDashboard"

const scoreClass = (s) => s >= 80 ? "score--high" : s >= 60 ? "score--mid" : "score--low"
const formatDate = (d) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short" })
const activityLevel = (count) => count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : 3

// ── Chhota SVG line chart (koi chart library install nahi karni padi) ──────────
const LineChart = ({ points, color }) => {
    const W = 360, H = 170
    const pad = { l: 32, r: 12, t: 12, b: 26 }

    if (points.length === 0) {
        return <p className="dash-empty">No data yet</p>
    }

    const innerW = W - pad.l - pad.r
    const x = (i) => points.length === 1 ? pad.l + innerW / 2 : pad.l + i * (innerW / (points.length - 1))
    const y = (v) => pad.t + (1 - v / 100) * (H - pad.t - pad.b)
    const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.score)}`).join(" ")

    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="dash-chart" role="img" aria-label="Score trend chart">
            {[ 0, 50, 100 ].map(g => (
                <g key={g}>
                    <line x1={pad.l} x2={W - pad.r} y1={y(g)} y2={y(g)} className="dash-chart__grid" />
                    <text x={pad.l - 6} y={y(g) + 4} textAnchor="end" className="dash-chart__tick">{g}</text>
                </g>
            ))}
            {points.length > 1 && <path d={path} className="dash-chart__line" style={{ stroke: color }} />}
            {points.map((p, i) => (
                <circle key={i} cx={x(i)} cy={y(p.score)} r="4.5" style={{ fill: color }}>
                    <title>{`${p.score}% on ${formatDate(p.date)}`}</title>
                </circle>
            ))}
            <text x={pad.l} y={H - 6} className="dash-chart__tick">{formatDate(points[ 0 ].date)}</text>
            {points.length > 1 && (
                <text x={W - pad.r} y={H - 6} textAnchor="end" className="dash-chart__tick">{formatDate(points[ points.length - 1 ].date)}</text>
            )}
        </svg>
    )
}

const StatCard = ({ label, value, sub }) => (
    <div className="dash-stat">
        <p className="dash-stat__value">{value}</p>
        <p className="dash-stat__label">{label}</p>
        {sub && <p className="dash-stat__sub">{sub}</p>}
    </div>
)

const Dashboard = () => {
    const navigate = useNavigate()
    const { data, loading, error, load } = useDashboard()

    useEffect(() => {
        load()
    }, [ load ])

    if (loading) {
        return <Loader text="Loading your progress..." />
    }

    if (error || !data) {
        return (
            <div className="dash-page">
                <div className="dash-wrap">
                    <p className="dash-error">{error || "Something went wrong."}</p>
                    <button className="button primary-button" onClick={load}>Try again</button>
                </div>
            </div>
        )
    }

    const { stats, activity, mockHistory, atsHistory, reports } = data

    return (
        <div className="dash-page">
            <div className="dash-wrap">
                <div className="dash-topbar">
                    <Link to="/" className="dash-link">← Home</Link>
                </div>
                <h1 className="dash-title">Your Progress</h1>
                <p className="dash-subtitle">Everything you've done so far, in one place.</p>

                {stats.reports === 0 ? (
                    <div className="dash-card dash-center">
                        <p>You haven't generated an interview plan yet.</p>
                        <button className="button primary-button" onClick={() => navigate("/")}>Create your first plan</button>
                    </div>
                ) : (
                    <>
                        {/* ── Stats ── */}
                        <div className="dash-stats">
                            <StatCard label="Interview plans" value={stats.reports} />
                            <StatCard
                                label="Mock interviews"
                                value={stats.mocksCompleted}
                                sub={stats.avgMockScore !== null ? `avg score ${stats.avgMockScore}%` : "none completed yet"}
                            />
                            <StatCard label="ATS checks" value={stats.atsRuns} />
                            <StatCard label="Roadmap tasks" value={`${stats.tasksDone}/${stats.tasksTotal}`} />
                            <StatCard
                                label="Day streak"
                                value={`🔥 ${stats.currentStreak}`}
                                sub={`longest ${stats.longestStreak}`}
                            />
                        </div>

                        {/* ── Activity ── */}
                        <div className="dash-card">
                            <h2 className="dash-h2">Last 14 days</h2>
                            <div className="dash-activity">
                                {activity.map(day => (
                                    <div
                                        key={day.date}
                                        className={`dash-activity__cell dash-activity__cell--${activityLevel(day.count)}`}
                                        title={`${formatDate(day.date)}: ${day.count} ${day.count === 1 ? "activity" : "activities"}`}
                                    />
                                ))}
                            </div>
                            <p className="dash-hint">Reports, mock interviews, ATS checks and roadmap tasks all count as activity.</p>
                        </div>

                        {/* ── Charts ── */}
                        <div className="dash-charts">
                            <div className="dash-card">
                                <h2 className="dash-h2">Mock interview scores</h2>
                                <LineChart points={mockHistory} color="#a371f7" />
                            </div>
                            <div className="dash-card">
                                <h2 className="dash-h2">ATS score trend</h2>
                                <LineChart points={atsHistory} color="#58a6ff" />
                            </div>
                        </div>

                        {/* ── Reports ── */}
                        <h2 className="dash-h2 dash-h2--section">Your interview plans</h2>
                        <div className="dash-reports">
                            {reports.map(r => (
                                <div key={r._id} className="dash-card dash-report">
                                    <div className="dash-report__head">
                                        <div>
                                            <h3>{r.title}</h3>
                                            <p className="dash-hint">Created {formatDate(r.createdAt)}</p>
                                        </div>
                                        <span className={`dash-chip ${scoreClass(r.matchScore)}`}>{r.matchScore}% match</span>
                                    </div>

                                    <div className="dash-progress">
                                        <div className="dash-progress__bar">
                                            <div className="dash-progress__fill" style={{ width: `${r.roadmap.percent}%` }} />
                                        </div>
                                        <span>Roadmap {r.roadmap.done}/{r.roadmap.total} ({r.roadmap.percent}%)</span>
                                    </div>

                                    <div className="dash-report__meta">
                                        <span>Mock: {r.bestMock !== null ? `best ${r.bestMock}% (${r.mockCount}x)` : "not tried"}</span>
                                        <span>ATS: {r.latestAts !== null ? `${r.latestAts}%` : "not checked"}</span>
                                    </div>

                                    <div className="dash-report__actions">
                                        <button className="button primary-button" onClick={() => navigate(`/interview/${r._id}`)}>Open plan</button>
                                        <button className="button secondary-button" onClick={() => navigate(`/ats/${r._id}`)}>ATS check</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </div>
    )
}

export default Dashboard