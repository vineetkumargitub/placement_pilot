const mongoose = require("mongoose")
const interviewReportModel = require("../models/interviewReport.model")
const atsAnalysisModel = require("../models/atsAnalysis.model")
const { analyzeResume } = require("../services/ats.service")

const MIN_RESUME_LENGTH = 100
const MAX_RESUME_LENGTH = 15000
const MAX_JD_LENGTH = 8000

/**
 * POST /api/ats/analyze/:interviewReportId
 * body (optional): { resumeText }  -> updated resume paste karke dobara check karne ke liye
 */
async function analyzeController(req, res) {
    const { interviewReportId } = req.params

    if (!mongoose.isValidObjectId(interviewReportId)) {
        return res.status(400).json({ message: "Invalid interview report id." })
    }

    // ownership: sirf apni report
    const report = await interviewReportModel.findOne({ _id: interviewReportId, user: req.user.id })
    if (!report) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    let resumeText
    let source = "original"

    if (req.body?.resumeText !== undefined) {
        if (typeof req.body.resumeText !== "string" || req.body.resumeText.trim().length < MIN_RESUME_LENGTH) {
            return res.status(400).json({ message: `Pasted resume is too short (min ${MIN_RESUME_LENGTH} characters).` })
        }
        if (req.body.resumeText.length > MAX_RESUME_LENGTH) {
            return res.status(400).json({ message: `Pasted resume is too long (max ${MAX_RESUME_LENGTH} characters).` })
        }
        resumeText = req.body.resumeText.trim()
        source = "custom"
    } else {
        resumeText = (report.resume || "").trim()
    }

    if (!resumeText) {
        return res.status(400).json({ message: "This report has no resume text. Paste your resume text to analyze it." })
    }

    let result
    try {
        result = await analyzeResume({
            resumeText: resumeText.slice(0, MAX_RESUME_LENGTH),
            jobDescription: (report.jobDescription || "").slice(0, MAX_JD_LENGTH)
        })
    } catch (err) {
        console.error("ATS analysis failed:", err)
        return res.status(502).json({ message: "AI could not analyze the resume. Please try again." })
    }

    const analysis = await atsAnalysisModel.create({
        user: req.user.id,
        interviewReport: report._id,
        source,
        ...result
    })

    res.status(201).json({ message: "ATS analysis completed.", analysis })
}

/** GET /api/ats/report/:interviewReportId -> is report ki last 10 analyses (newest first) */
async function getAnalysesController(req, res) {
    const { interviewReportId } = req.params

    if (!mongoose.isValidObjectId(interviewReportId)) {
        return res.status(400).json({ message: "Invalid interview report id." })
    }

    const report = await interviewReportModel.findOne({ _id: interviewReportId, user: req.user.id }).select("_id")
    if (!report) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    const analyses = await atsAnalysisModel
        .find({ interviewReport: interviewReportId, user: req.user.id })
        .sort({ createdAt: -1 })
        .limit(10)

    res.status(200).json({ message: "ATS analyses fetched.", analyses })
}

module.exports = { analyzeController, getAnalysesController }