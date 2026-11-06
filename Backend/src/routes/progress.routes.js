const express = require("express")
const authMiddleware = require("../middlewares/auth.middlewares")
const progressController = require("../controllers/progress.controller")

const progressRouter = express.Router()

progressRouter.get("/dashboard", authMiddleware, progressController.getDashboardController)
progressRouter.get("/roadmap/:interviewReportId", authMiddleware, progressController.getRoadmapProgressController)
progressRouter.put("/roadmap/:interviewReportId", authMiddleware, progressController.toggleRoadmapTaskController)

module.exports = progressRouter