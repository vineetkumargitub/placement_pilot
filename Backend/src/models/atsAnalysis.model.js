const mongoose = require("mongoose")

const keywordSchema = new mongoose.Schema({
    keyword: { type: String, required: true },
    importance: { type: String, enum: [ "high", "medium", "low" ], default: "medium" },
    category: { type: String, default: "other" },
    found: { type: Boolean, default: false }      // resume mein mila ya nahi (server decide karta hai, AI nahi)
}, { _id: false })

const sectionSchema = new mongoose.Schema({
    name: { type: String, required: true },
    score: { type: Number, min: 0, max: 100, required: true },
    feedback: { type: String, default: "" },
    suggestions: [ String ]
}, { _id: false })

const rewriteSchema = new mongoose.Schema({
    original: { type: String, default: "" },
    improved: { type: String, default: "" },
    reason: { type: String, default: "" }
}, { _id: false })

const atsAnalysisSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
    interviewReport: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewReport", required: true },

    // "original" = report banate waqt upload hua resume, "custom" = user ne updated text paste kiya
    source: { type: String, enum: [ "original", "custom" ], default: "original" },

    atsScore: { type: Number, min: 0, max: 100, required: true },
    keywordScore: { type: Number, min: 0, max: 100, required: true },
    sectionScore: { type: Number, min: 0, max: 100, required: true },

    keywords: [ keywordSchema ],
    sections: [ sectionSchema ],
    bulletRewrites: [ rewriteSchema ],
    topFixes: [ String ],
    summary: { type: String, default: "" }
}, { timestamps: true })

module.exports = mongoose.model("AtsAnalysis", atsAnalysisSchema)