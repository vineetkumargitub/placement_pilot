const express = require("express")
const authMiddleware = require("../middlewares/auth.middlewares")
const atsController = require("../controllers/ats.controller")

const atsRouter = express.Router()

atsRouter.post("/analyze/:interviewReportId", authMiddleware, atsController.analyzeController)
atsRouter.get("/report/:interviewReportId", authMiddleware, atsController.getAnalysesController)

module.exports = atsRouter