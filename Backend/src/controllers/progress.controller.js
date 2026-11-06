const mongoose = require("mongoose")
const interviewReportModel = require("../models/interviewReport.model")
const roadmapProgressModel = require("../models/roadmapProgress.model")
const mockInterviewModel = require("../models/mockInterview.model")
const atsAnalysisModel = require("../models/atsAnalysis.model")
const { buildActivity, countTasks, validKeys } = require("../services/dashboard.service")

const taskKey = (day, taskIndex) => `${day}-${taskIndex}`

/** GET /api/progress/roadmap/:interviewReportId  -> { completed: ["1-0","1-2"], total, done } */
async function getRoadmapProgressController(req, res) {
    const { interviewReportId } = req.params
    if (!mongoose.isValidObjectId(interviewReportId)) {
        return res.status(400).json({ message: "Invalid interview report id." })
    }

    const report = await interviewReportModel.findOne({ _id: interviewReportId, user: req.user.id }).select("preparationPlan")
    if (!report) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    const progress = await roadmapProgressModel.findOne({ user: req.user.id, interviewReport: interviewReportId })

    const valid = validKeys(report.preparationPlan)
    const completed = (progress?.completedTasks || []).map(t => t.key).filter(k => valid.has(k))

    res.status(200).json({
        message: "Roadmap progress fetched.",
        completed,
        done: completed.length,
        total: valid.size
    })
}

/**
 * PUT /api/progress/roadmap/:interviewReportId   body: { day, taskIndex, done }
 * Ek task tick / untick karta hai.
 */
async function toggleRoadmapTaskController(req, res) {
    const { interviewReportId } = req.params
    const { day, taskIndex, done } = req.body

    if (!mongoose.isValidObjectId(interviewReportId)) {
        return res.status(400).json({ message: "Invalid interview report id." })
    }
    if (!Number.isInteger(day) || !Number.isInteger(taskIndex) || typeof done !== "boolean") {
        return res.status(400).json({ message: "day, taskIndex (integers) and done (boolean) are required." })
    }

    const report = await interviewReportModel.findOne({ _id: interviewReportId, user: req.user.id }).select("preparationPlan")
    if (!report) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    // client ki di hui key plan mein sach mein hai ya nahi (warna koi bhi fake keys bhar sakta hai)
    const key = taskKey(day, taskIndex)
    if (!validKeys(report.preparationPlan).has(key)) {
        return res.status(400).json({ message: "This task does not exist in the roadmap." })
    }

    const filter = { user: req.user.id, interviewReport: interviewReportId }

    if (done) {
        try {
            // Atomic: key pehle se na ho tabhi push. Document na ho to upsert se ban jata hai.
            await roadmapProgressModel.updateOne(
                { ...filter, "completedTasks.key": { $ne: key } },
                { $push: { completedTasks: { key, completedAt: new Date() } } },
                { upsert: true }
            )
        } catch (err) {
            // 11000 = duplicate key: document hai aur task pehle se tick hai. Ye theek hai, kuch karna nahi.
            if (err.code !== 11000) throw err
        }
    } else {
        await roadmapProgressModel.updateOne(filter, { $pull: { completedTasks: { key } } })
    }

    res.status(200).json({ message: "Progress updated.", key, done })
}

/** GET /api/progress/dashboard?tzOffset=-330 */
async function getDashboardController(req, res) {
    const userId = req.user.id
    const parsedOffset = parseInt(req.query.tzOffset, 10)
    const tzOffset = Number.isNaN(parsedOffset) ? 0 : Math.max(-840, Math.min(840, parsedOffset))

    const [ reports, progresses, mocks, atsRuns ] = await Promise.all([
        interviewReportModel.find({ user: userId }).select("title matchScore createdAt preparationPlan").sort({ createdAt: -1 }),
        roadmapProgressModel.find({ user: userId }),
        mockInterviewModel.find({ user: userId, status: "completed" }).select("title overallScore interviewReport updatedAt").sort({ updatedAt: 1 }),
        atsAnalysisModel.find({ user: userId }).select("atsScore interviewReport createdAt").sort({ createdAt: 1 })
    ])

    const progressByReport = new Map(progresses.map(p => [ String(p.interviewReport), p ]))

    // ── per report summary ──
    const reportCards = reports.map(r => {
        const id = String(r._id)
        const valid = validKeys(r.preparationPlan)
        const total = countTasks(r.preparationPlan)
        const done = (progressByReport.get(id)?.completedTasks || []).filter(t => valid.has(t.key)).length

        const reportMocks = mocks.filter(m => String(m.interviewReport) === id)
        const reportAts = atsRuns.filter(a => String(a.interviewReport) === id)

        return {
            _id: r._id,
            title: r.title,
            matchScore: r.matchScore,
            createdAt: r.createdAt,
            roadmap: { done, total, percent: total ? Math.round((done / total) * 100) : 0 },
            mockCount: reportMocks.length,
            bestMock: reportMocks.length ? Math.max(...reportMocks.map(m => m.overallScore)) : null,
            latestAts: reportAts.length ? reportAts[ reportAts.length - 1 ].atsScore : null
        }
    })

    // ── activity (streak) ──
    const events = [
        ...reports.map(r => r.createdAt),
        ...mocks.map(m => m.updatedAt),
        ...atsRuns.map(a => a.createdAt),
        ...progresses.flatMap(p => p.completedTasks.map(t => t.completedAt))
    ]
    const activity = buildActivity(events, { tzOffset })

    // ── stats ──
    const tasksDone = reportCards.reduce((s, r) => s + r.roadmap.done, 0)
    const tasksTotal = reportCards.reduce((s, r) => s + r.roadmap.total, 0)
    const avgMock = mocks.length ? Math.round(mocks.reduce((s, m) => s + m.overallScore, 0) / mocks.length) : null

    res.status(200).json({
        message: "Dashboard fetched.",
        stats: {
            reports: reports.length,
            mocksCompleted: mocks.length,
            avgMockScore: avgMock,
            atsRuns: atsRuns.length,
            tasksDone,
            tasksTotal,
            currentStreak: activity.currentStreak,
            longestStreak: activity.longestStreak
        },
        activity: activity.days,
        mockHistory: mocks.slice(-10).map(m => ({ date: m.updatedAt, score: m.overallScore, title: m.title })),
        atsHistory: atsRuns.slice(-10).map(a => ({ date: a.createdAt, score: a.atsScore })),
        reports: reportCards
    })
}

module.exports = { getRoadmapProgressController, toggleRoadmapTaskController, getDashboardController }