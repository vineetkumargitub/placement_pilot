const mongoose = require("mongoose")

// Ek user + ek report ke liye ek hi document. Isme sirf "kaunse tasks complete hue" store hota hai.
// Task ki key = `${day}-${taskIndex}`, jaise "3-1" = Day 3 ka 2nd task.
const roadmapProgressSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
    interviewReport: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewReport", required: true },
    completedTasks: [ new mongoose.Schema({
        key: { type: String, required: true },
        completedAt: { type: Date, default: Date.now }   // streak calculate karne ke liye
    }, { _id: false }) ]
}, { timestamps: true })

// Ek (user, report) pair ka sirf ek document -> toggle atomic ho sakta hai
roadmapProgressSchema.index({ user: 1, interviewReport: 1 }, { unique: true })

module.exports = mongoose.model("RoadmapProgress", roadmapProgressSchema)