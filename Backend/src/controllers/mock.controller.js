const mongoose = require("mongoose")
const interviewReportModel = require("../models/interviewReport.model")
const mockInterviewModel = require("../models/mockInterview.model")
const { evaluateAnswer, generateOverallFeedback } = require("../services/mock.service")

const MAX_ANSWER_LENGTH = 3000
const MIN_ANSWER_LENGTH = 5

function shuffle(arr) {
    const a = [ ...arr ]
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ a[ i ], a[ j ] ] = [ a[ j ], a[ i ] ]
    }
    return a
}

function clampCount(value, fallback) {
    const n = parseInt(value, 10)
    if (Number.isNaN(n)) return fallback
    return Math.max(0, Math.min(10, n))
}

// Session dhoondo, lekin sirf agar wo isi logged-in user ki ho (ownership check)
async function findOwnSession(sessionId, userId) {
    if (!mongoose.isValidObjectId(sessionId)) return null
    return mockInterviewModel.findOne({ _id: sessionId, user: userId })
}

/**
 * POST /api/mock/start/:interviewReportId
 * Report ke questions mein se random questions chun kar nayi mock session banata hai.
 */
async function startMockInterviewController(req, res) {
    const { interviewReportId } = req.params

    if (!mongoose.isValidObjectId(interviewReportId)) {
        return res.status(400).json({ message: "Invalid interview report id." })
    }

    const report = await interviewReportModel.findOne({ _id: interviewReportId, user: req.user.id })
    if (!report) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    const technicalCount = clampCount(req.body?.technicalCount, 5)
    const behavioralCount = clampCount(req.body?.behavioralCount, 3)

    const technical = shuffle(report.technicalQuestions).slice(0, technicalCount)
        .map(q => ({ question: q.question, intention: q.intention, type: "technical" }))
    const behavioral = shuffle(report.behavioralQuestions).slice(0, behavioralCount)
        .map(q => ({ question: q.question, intention: q.intention, type: "behavioral" }))

    const questions = [ ...technical, ...behavioral ]
    if (questions.length === 0) {
        return res.status(400).json({ message: "This report has no questions to practice." })
    }

    const session = await mockInterviewModel.create({
        user: req.user.id,
        interviewReport: report._id,
        title: report.title,
        questions
    })

    res.status(201).json({ message: "Mock interview started.", session })
}

/**
 * POST /api/mock/:sessionId/answer   body: { questionIndex, answer }
 */
async function submitAnswerController(req, res) {
    const { sessionId } = req.params
    const { questionIndex, answer } = req.body

    const session = await findOwnSession(sessionId, req.user.id)
    if (!session) {
        return res.status(404).json({ message: "Mock interview not found." })
    }
    if (session.status === "completed") {
        return res.status(400).json({ message: "This mock interview is already completed." })
    }

    if (!Number.isInteger(questionIndex) || questionIndex < 0 || questionIndex >= session.questions.length) {
        return res.status(400).json({ message: "Invalid question index." })
    }

    const trimmed = typeof answer === "string" ? answer.trim() : ""
    if (trimmed.length < MIN_ANSWER_LENGTH) {
        return res.status(400).json({ message: `Answer is too short (min ${MIN_ANSWER_LENGTH} characters).` })
    }
    if (trimmed.length > MAX_ANSWER_LENGTH) {
        return res.status(400).json({ message: `Answer is too long (max ${MAX_ANSWER_LENGTH} characters).` })
    }

    const q = session.questions[ questionIndex ]

    let evaluation
    try {
        evaluation = await evaluateAnswer({
            jobTitle: session.title,
            type: q.type,
            question: q.question,
            intention: q.intention,
            answer: trimmed
        })
    } catch (err) {
        console.error("AI evaluation failed:", err)
        return res.status(502).json({ message: "AI could not evaluate your answer. Please try again." })
    }

    q.answered = true
    q.userAnswer = trimmed
    q.score = evaluation.score
    q.feedback = evaluation.feedback
    q.strengths = evaluation.strengths
    q.improvements = evaluation.improvements
    q.idealAnswer = evaluation.idealAnswer
    await session.save()

    res.status(200).json({
        message: "Answer evaluated.",
        questionIndex,
        question: session.questions[ questionIndex ]
    })
}

/**
 * POST /api/mock/:sessionId/finish
 * Score = answered questions ka average (0-10) * 10  => 0-100
 */
async function finishMockInterviewController(req, res) {
    const session = await findOwnSession(req.params.sessionId, req.user.id)
    if (!session) {
        return res.status(404).json({ message: "Mock interview not found." })
    }

    if (session.status === "completed") {
        return res.status(200).json({ message: "Already completed.", session })
    }

    const answered = session.questions.filter(q => q.answered)
    if (answered.length === 0) {
        return res.status(400).json({ message: "Answer at least one question before finishing." })
    }

    const avg = answered.reduce((sum, q) => sum + q.score, 0) / answered.length
    const overallScore = Math.round(avg * 10)

    let overallFeedback
    try {
        overallFeedback = await generateOverallFeedback({
            jobTitle: session.title,
            answeredQuestions: answered,
            overallScore
        })
    } catch (err) {
        // summary na bane to bhi interview complete ho jana chahiye
        console.error("AI summary failed:", err)
        overallFeedback = "Summary could not be generated. Review the feedback on each question below."
    }

    session.overallScore = overallScore
    session.overallFeedback = overallFeedback
    session.status = "completed"
    await session.save()

    res.status(200).json({ message: "Mock interview completed.", session })
}

/** GET /api/mock/:sessionId */
async function getMockInterviewController(req, res) {
    const session = await findOwnSession(req.params.sessionId, req.user.id)
    if (!session) {
        return res.status(404).json({ message: "Mock interview not found." })
    }
    res.status(200).json({ message: "Mock interview fetched.", session })
}

/** GET /api/mock  -> user ki saari sessions (summary), newest first */
async function getAllMockInterviewsController(req, res) {
    const sessions = await mockInterviewModel
        .find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .select("title status overallScore interviewReport createdAt")

    res.status(200).json({ message: "Mock interviews fetched.", sessions })
}

module.exports = {
    startMockInterviewController,
    submitAnswerController,
    finishMockInterviewController,
    getMockInterviewController,
    getAllMockInterviewsController
}