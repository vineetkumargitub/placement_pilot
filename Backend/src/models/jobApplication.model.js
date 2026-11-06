const mongoose = require("mongoose")

const STATUSES = [ "wishlist", "applied", "interview", "offer", "rejected" ]

const jobApplicationSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },

    company: { type: String, required: [ true, "Company is required" ], trim: true, maxlength: 100 },
    role: { type: String, required: [ true, "Role is required" ], trim: true, maxlength: 120 },
    status: { type: String, enum: STATUSES, default: "wishlist" },

    jobUrl: { type: String, default: "", maxlength: 500 },
    location: { type: String, default: "", maxlength: 100 },
    salary: { type: String, default: "", maxlength: 60 },
    notes: { type: String, default: "", maxlength: 2000 },

    appliedDate: { type: Date, default: null },
    followUpDate: { type: Date, default: null },

    // optional link: is job ke liye banaya gaya interview plan
    interviewReport: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewReport", default: null },

    // Har status change ka record. Isse pata chalta hai ki application kabhi "interview" tak pahunchi thi ya nahi,
    // chahe baad mein rejected ho gayi ho (interview rate nikaalne ke liye).
    statusHistory: [ new mongoose.Schema({
        status: { type: String, enum: STATUSES },
        at: { type: Date, default: Date.now }
    }, { _id: false }) ]
}, { timestamps: true })

jobApplicationSchema.index({ user: 1, updatedAt: -1 })

const JobApplication = mongoose.model("JobApplication", jobApplicationSchema)

module.exports = JobApplication
module.exports.STATUSES = STATUSES