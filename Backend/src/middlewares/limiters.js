const rateLimit = require("./rateLimit.middleware")

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE

// Login / register: password guess karne wale (brute force) rokne ke liye
const authLimiter = rateLimit({
    windowMs: 15 * MINUTE,
    max: 10,
    methods: [ "POST" ],
    message: "Too many attempts. Please wait a few minutes and try again."
})

// Forgot password: kisi ke inbox mein email spam na ho
const forgotPasswordLimiter = rateLimit({
    windowMs: HOUR,
    max: 5,
    methods: [ "POST" ],
    message: "Too many reset requests. Please try again in an hour."
})

// Change password, delete account, reset password
const accountLimiter = rateLimit({
    windowMs: 15 * MINUTE,
    max: 20,
    methods: [ "POST", "DELETE" ],
    message: "Too many requests. Please try again later."
})

// AI wale endpoints (report, mock answers, ATS, resume PDF): Gemini quota aur Puppeteer ka kharcha bachane ke liye.
// Sirf POST par; padhne (GET) wali requests par koi limit nahi.
const aiLimiter = rateLimit({
    windowMs: HOUR,
    max: Number(process.env.RATE_LIMIT_AI_MAX) || 60,
    methods: [ "POST" ],
    message: "You've reached the hourly limit for AI features. Please try again later."
})

module.exports = { authLimiter, forgotPasswordLimiter, accountLimiter, aiLimiter }