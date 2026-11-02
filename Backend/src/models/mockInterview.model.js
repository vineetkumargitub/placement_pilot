const mongoose = require("mongoose")

// Ek question + user ka answer + AI ka evaluation, sab ek jagah.
// Array index se identify karte hain, isliye alag _id nahi chahiye.
const mockQuestionSchema = new mongoose.Schema({
    question: { type: String, required: true },
    intention: { type: String, default: "" },
    type: { type: String, enum: [ "technical", "behavioral" ], required: true },

    answered: { type: Boolean, default: false },
    userAnswer: { type: String, default: "" },
    score: { type: Number, min: 0, max: 10, default: null },
    feedback: { type: String, default: "" },
    strengths: [ String ],
    improvements: [ String ],
    idealAnswer: { type: String, default: "" }
}, { _id: false })

const mockInterviewSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
    interviewReport: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewReport", required: true },
    title: { type: String, default: "Mock Interview" },
    questions: [ mockQuestionSchema ],
    status: { type: String, enum: [ "in-progress", "completed" ], default: "in-progress" },
    overallScore: { type: Number, min: 0, max: 100, default: null },   // 0-100
    overallFeedback: { type: String, default: "" }
}, { timestamps: true })

module.exports = mongoose.model("MockInterview", mockInterviewSchema)