const mongoose = require("mongoose")
const jobApplicationModel = require("../models/jobApplication.model")
const interviewReportModel = require("../models/interviewReport.model")

const STATUSES = jobApplicationModel.STATUSES
const MAX_APPLICATIONS = 500

const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key)

/**
 * Body se sirf allowed fields uthata hai (whitelist) aur validate karta hai.
 * Whitelist ka matlab: koi body mein "user" ya "statusHistory" bhej de to wo ignore hoga (mass assignment attack se bachav).
 * Return: { data } ya { error }
 */
function parseBody(body, { isCreate }) {
    const data = {}
    const src = body && typeof body === "object" ? body : {}

    const text = (key, label, max, required = false) => {
        if (!has(src, key)) {
            return required && isCreate ? `${label} is required.` : null
        }
        if (src[ key ] !== null && typeof src[ key ] !== "string") return `${label} must be text.`
        const value = (src[ key ] || "").trim()
        if (required && !value) return `${label} is required.`
        if (value.length > max) return `${label} is too long (max ${max} characters).`
        data[ key ] = value
        return null
    }

    const date = (key, label) => {
        if (!has(src, key)) return null
        if (src[ key ] === "" || src[ key ] === null) { data[ key ] = null; return null }
        const d = new Date(src[ key ])
        if (typeof src[ key ] !== "string" || Number.isNaN(d.getTime()) || d.getUTCFullYear() < 2000 || d.getUTCFullYear() > 2100) {
            return `${label} is not a valid date.`
        }
        data[ key ] = d
        return null
    }

    const errors = [
        text("company", "Company", 100, true),
        text("role", "Role", 120, true),
        text("location", "Location", 100),
        text("salary", "Salary", 60),
        text("notes", "Notes", 2000),
        text("jobUrl", "Job link", 500),
        date("appliedDate", "Applied date"),
        date("followUpDate", "Follow-up date")
    ].filter(Boolean)

    if (errors.length) return { error: errors[ 0 ] }

    // Job link sirf http/https ho. Warna "javascript:..." jaisa link frontend par click hote hi script chala sakta hai (XSS).
    if (data.jobUrl) {
        try {
            const url = new URL(data.jobUrl)
            if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("bad protocol")
        } catch {
            return { error: "Job link must be a valid http(s) URL." }
        }
    }

    if (has(src, "status")) {
        if (!STATUSES.includes(src.status)) return { error: `Status must be one of: ${STATUSES.join(", ")}.` }
        data.status = src.status
    }

    if (has(src, "interviewReport")) {
        const v = src.interviewReport
        if (v === "" || v === null) data.interviewReport = null
        else if (typeof v === "string" && mongoose.isValidObjectId(v)) data.interviewReport = v
        else return { error: "Invalid interview plan." }
    }

    return { data }
}

// Linked report sach mein isi user ki hai? (kisi aur ki report link na ho sake)
async function checkReportOwnership(reportId, userId) {
    if (!reportId) return true
    const report = await interviewReportModel.findOne({ _id: reportId, user: userId }).select("_id")
    return Boolean(report)
}

async function findOwn(id, userId) {
    if (!mongoose.isValidObjectId(id)) return null
    return jobApplicationModel.findOne({ _id: id, user: userId })
}

/** GET /api/jobs -> { applications, reports }  (reports = form ke dropdown ke liye) */
async function listJobsController(req, res) {
    const [ applications, reports ] = await Promise.all([
        jobApplicationModel.find({ user: req.user.id }).sort({ updatedAt: -1 }).limit(MAX_APPLICATIONS),
        interviewReportModel.find({ user: req.user.id }).select("title matchScore").sort({ createdAt: -1 })
    ])
    res.status(200).json({ message: "Applications fetched.", applications, reports })
}

/** POST /api/jobs */
async function createJobController(req, res) {
    const count = await jobApplicationModel.countDocuments({ user: req.user.id })
    if (count >= MAX_APPLICATIONS) {
        return res.status(400).json({ message: `You can track up to ${MAX_APPLICATIONS} applications.` })
    }

    const { data, error } = parseBody(req.body, { isCreate: true })
    if (error) return res.status(400).json({ message: error })

    if (!(await checkReportOwnership(data.interviewReport, req.user.id))) {
        return res.status(404).json({ message: "Interview plan not found." })
    }

    const status = data.status || "wishlist"
    // "Applied" column mein daalte hi applied date auto-set (agar user ne nahi di)
    if (status === "applied" && !data.appliedDate) data.appliedDate = new Date()

    const application = await jobApplicationModel.create({
        ...data,
        status,
        user: req.user.id,
        statusHistory: [ { status, at: new Date() } ]
    })

    res.status(201).json({ message: "Application added.", application })
}

/** PATCH /api/jobs/:id  (partial update; drag-and-drop bhi yahi use karta hai: { status }) */
async function updateJobController(req, res) {
    const application = await findOwn(req.params.id, req.user.id)
    if (!application) return res.status(404).json({ message: "Application not found." })

    const { data, error } = parseBody(req.body, { isCreate: false })
    if (error) return res.status(400).json({ message: error })

    if (data.interviewReport && !(await checkReportOwnership(data.interviewReport, req.user.id))) {
        return res.status(404).json({ message: "Interview plan not found." })
    }

    const previousStatus = application.status
    for (const [ key, value ] of Object.entries(data)) {
        application[ key ] = value
    }

    if (data.status && data.status !== previousStatus) {
        application.statusHistory.push({ status: data.status, at: new Date() })
        if (data.status === "applied" && !application.appliedDate) application.appliedDate = new Date()
    }

    await application.save()
    res.status(200).json({ message: "Application updated.", application })
}

/** DELETE /api/jobs/:id */
async function deleteJobController(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(404).json({ message: "Application not found." })
    }
    const result = await jobApplicationModel.deleteOne({ _id: req.params.id, user: req.user.id })
    if (result.deletedCount === 0) {
        return res.status(404).json({ message: "Application not found." })
    }
    res.status(200).json({ message: "Application deleted." })
}

module.exports = { listJobsController, createJobController, updateJobController, deleteJobController }