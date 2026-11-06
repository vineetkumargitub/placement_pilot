const mongoose = require("mongoose")


const roadmapProgressSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
    interviewReport: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewReport", required: true },
    completedTasks: [ new mongoose.Schema({
        key: { type: String, required: true },
        completedAt: { type: Date, default: Date.now }   // streak calculate karne ke liye
    }, { _id: false }) ]
}, { timestamps: true })


roadmapProgressSchema.index({ user: 1, interviewReport: 1 }, { unique: true })

module.exports = mongoose.model("RoadmapProgress", roadmapProgressSchema)