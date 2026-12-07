const crypto = require("crypto")
const bcrypt = require("bcrypt")
const jwt = require("jsonwebtoken")

const userModel = require("../models/user.model")
const passwordResetModel = require("../models/passwordReset.model")
const tokenBlacklistModel = require("../models/blacklist.model")
const interviewReportModel = require("../models/interviewReport.model")
const mockInterviewModel = require("../models/mockInterview.model")
const atsAnalysisModel = require("../models/atsAnalysis.model")
const roadmapProgressModel = require("../models/roadmapProgress.model")
const jobApplicationModel = require("../models/jobApplication.model")
const { sendPasswordResetEmail } = require("../services/mail.service")

const RESET_TTL_MS = 15 * 60 * 1000
const MIN_PASSWORD = 8
const MAX_PASSWORD = 72    // bcrypt sirf pehle 72 bytes dekhta hai

const isProd = process.env.NODE_ENV === "production"
const cookieOptions = {
    httpOnly: true,                          // JS se token padha nahi ja sakta
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: 24 * 60 * 60 * 1000
}

const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex")
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

function validateNewPassword(password) {
    if (typeof password !== "string" || password.length < MIN_PASSWORD) {
        return `Password must be at least ${MIN_PASSWORD} characters long.`
    }
    if (password.length > MAX_PASSWORD) {
        return `Password must be at most ${MAX_PASSWORD} characters long.`
    }
    return null
}

/**
 * POST /api/account/forgot-password   body: { email }
 * Email registered ho ya na ho, jawab hamesha ek jaisa (warna attacker pata laga leta hai kaun registered hai).
 */
async function forgotPasswordController(req, res) {
    const email = typeof req.body?.email === "string" ? req.body.email.trim() : ""
    if (!email) {
        return res.status(400).json({ message: "Please provide your email." })
    }

    // Purane users ka email lowercase mein store nahi hua, isliye case-insensitive exact match.
    // escapeRegex zaroori hai, warna "a.b@x.com" ka "." kisi bhi character se match ho jata.
    const user = await userModel.findOne({ email: new RegExp(`^${escapeRegex(email)}$`, "i") })

    if (user) {
        // Pehle ke saare reset links band, sirf latest chalega
        await passwordResetModel.deleteMany({ user: user._id })

        const token = crypto.randomBytes(32).toString("hex")   // 256-bit random, guess nahi ho sakta
        await passwordResetModel.create({
            user: user._id,
            tokenHash: sha256(token),
            expiresAt: new Date(Date.now() + RESET_TTL_MS)
        })

        const clientUrl = process.env.CLIENT_URL || "http://localhost:5173"
        try {
            await sendPasswordResetEmail(user.email, `${clientUrl}/#/reset-password/${token}`)
        } catch (err) {
            // Email fail hua to bhi user ko wahi jawab (warna pata chal jata ki account hai)
            console.error("Password reset email failed:", err.message)
        }
    }

    res.status(200).json({ message: "If an account exists for that email, a reset link has been sent." })
}

/** POST /api/account/reset-password   body: { token, password } */
async function resetPasswordController(req, res) {
    const { token, password } = req.body || {}

    if (typeof token !== "string" || !token) {
        return res.status(400).json({ message: "This reset link is invalid or has expired." })
    }

    // Password pehle validate, taaki chhoti galti par token waste na ho
    const passwordError = validateNewPassword(password)
    if (passwordError) {
        return res.status(400).json({ message: passwordError })
    }

    // findOneAndDelete = atomic: token ek hi baar use ho sakta hai, chahe 2 requests ek saath aayein
    const record = await passwordResetModel.findOneAndDelete({
        tokenHash: sha256(token),
        expiresAt: { $gt: new Date() }
    })
    if (!record) {
        return res.status(400).json({ message: "This reset link is invalid or has expired." })
    }

    const hash = await bcrypt.hash(password, 10)
    await userModel.updateOne(
        { _id: record.user },
        { $set: { password: hash, passwordChangedAt: new Date() } }   // passwordChangedAt se purane sessions band
    )
    await passwordResetModel.deleteMany({ user: record.user })

    res.status(200).json({ message: "Password updated. You can log in now." })
}

/** POST /api/account/change-password   body: { currentPassword, newPassword }   (login zaroori) */
async function changePasswordController(req, res) {
    const { currentPassword, newPassword } = req.body || {}

    if (typeof currentPassword !== "string" || !currentPassword) {
        return res.status(400).json({ message: "Please enter your current password." })
    }
    const passwordError = validateNewPassword(newPassword)
    if (passwordError) {
        return res.status(400).json({ message: passwordError })
    }
    if (newPassword === currentPassword) {
        return res.status(400).json({ message: "New password must be different from the current one." })
    }

    const user = await userModel.findById(req.user.id)
    if (!user) {
        return res.status(404).json({ message: "Account not found." })
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password)
    if (!isMatch) {
        return res.status(400).json({ message: "Current password is incorrect." })
    }

    user.password = await bcrypt.hash(newPassword, 10)
    user.passwordChangedAt = new Date()
    await user.save()

    // Doosri devices ke tokens ab invalid. Is device ko naya token do, taaki yahan logout na ho.
    const token = jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET, { expiresIn: "1d" })
    res.cookie("token", token, cookieOptions)

    res.status(200).json({ message: "Password changed successfully.", token })
}

/** DELETE /api/account   body: { password }   (login zaroori) -> user ka saara data hamesha ke liye delete */
async function deleteAccountController(req, res) {
    const { password } = req.body || {}
    if (typeof password !== "string" || !password) {
        return res.status(400).json({ message: "Please enter your password to delete your account." })
    }

    const user = await userModel.findById(req.user.id)
    if (!user) {
        return res.status(404).json({ message: "Account not found." })
    }

    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch) {
        return res.status(400).json({ message: "Password is incorrect." })
    }

    const userId = user._id

    // Pehle saara data, sabse last mein user. (Standalone MongoDB mein transaction nahi hota;
    // beech mein fail ho to user abhi bhi hai, to dobara try karke baaki data hata sakta hai.)
    await Promise.all([
        interviewReportModel.deleteMany({ user: userId }),
        mockInterviewModel.deleteMany({ user: userId }),
        atsAnalysisModel.deleteMany({ user: userId }),
        roadmapProgressModel.deleteMany({ user: userId }),
        jobApplicationModel.deleteMany({ user: userId }),
        passwordResetModel.deleteMany({ user: userId })
    ])
    await userModel.deleteOne({ _id: userId })

    const authorization = req.get("authorization") || ""
    const bearerToken = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : null
    const token = req.cookies?.token || bearerToken
    if (token) await tokenBlacklistModel.create({ token })
    res.clearCookie("token", { httpOnly: cookieOptions.httpOnly, secure: cookieOptions.secure, sameSite: cookieOptions.sameSite })

    res.status(200).json({ message: "Your account and all its data have been deleted." })
}

module.exports = {
    forgotPasswordController,
    resetPasswordController,
    changePasswordController,
    deleteAccountController
}
