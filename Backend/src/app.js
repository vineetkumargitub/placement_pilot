
const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const {
    authLimiter,
    forgotPasswordLimiter,
    accountLimiter,
    aiLimiter
} = require("./middlewares/limiters");

const app = express();

// Allowed frontend URLs
const allowedOrigins = [
    "http://localhost:5173",
    "https://placement-pilot-1.onrender.com",
    "https://placement-pilot-1-0.onrender.com",
    process.env.FRONTEND_URL
].filter(Boolean);

// CORS configuration
app.use(cors({
    origin: function (origin, callback) {

        // Allow requests without origin (Postman, etc.)
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

// Middlewares
app.use(cookieParser());
app.use(express.json());

// Import routes
const authRouter = require("./routes/auth.routes");
const interviewRouter = require("./routes/interview.routes");
const mockRouter = require("./routes/mock.routes");
const atsRouter = require("./routes/ats.routes");
const progressRouter = require("./routes/progress.routes");
const jobRouter = require("./routes/job.routes");
const accountRouter = require("./routes/account.routes");

// Rate limiters
app.use(
    ["/api/auth/login", "/api/auth/register"],
    authLimiter
);

app.use("/api/account/forgot-password", forgotPasswordLimiter);

app.use("/api/account", accountLimiter);

app.use(
    ["/api/interview", "/api/mock", "/api/ats"],
    aiLimiter
);

// API Routes
app.use("/api/auth", authRouter);
app.use("/api/interview", interviewRouter);
app.use("/api/mock", mockRouter);
app.use("/api/ats", atsRouter);
app.use("/api/progress", progressRouter);
app.use("/api/jobs", jobRouter);
app.use("/api/account", accountRouter);

// Default route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Placement Pilot API is running!"
    });
});

// Export app
module.exports = app;
