const express = require("express")
const authMiddleware = require("../middlewares/auth.middlewares")
const accountController = require("../controllers/account.controller")

const accountRouter = express.Router()

// Public (login ke bina): user ko password yaad nahi, to token kahan se laayega
accountRouter.post("/forgot-password", accountController.forgotPasswordController)
accountRouter.post("/reset-password", accountController.resetPasswordController)

// Login zaroori
accountRouter.post("/change-password", authMiddleware, accountController.changePasswordController)
accountRouter.delete("/", authMiddleware, accountController.deleteAccountController)

module.exports = accountRouter