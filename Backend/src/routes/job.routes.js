const express = require("express")
const authMiddleware = require("../middlewares/auth.middlewares")
const jobController = require("../controllers/job.controller")

const jobRouter = express.Router()

jobRouter.get("/", authMiddleware, jobController.listJobsController)
jobRouter.post("/", authMiddleware, jobController.createJobController)
jobRouter.patch("/:id", authMiddleware, jobController.updateJobController)
jobRouter.delete("/:id", authMiddleware, jobController.deleteJobController)

module.exports = jobRouter