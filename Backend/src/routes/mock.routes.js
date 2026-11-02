const express = require("express")
const authMiddleware = require("../middlewares/auth.middlewares")
const mockController = require("../controllers/mock.controller")

const mockRouter = express.Router()

mockRouter.post("/start/:interviewReportId", authMiddleware, mockController.startMockInterviewController)
mockRouter.get("/", authMiddleware, mockController.getAllMockInterviewsController)
mockRouter.get("/:sessionId", authMiddleware, mockController.getMockInterviewController)
mockRouter.post("/:sessionId/answer", authMiddleware, mockController.submitAnswerController)
mockRouter.post("/:sessionId/finish", authMiddleware, mockController.finishMockInterviewController)

module.exports = mockRouter